import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins/admin";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import type { Database } from "../../database/client.server";
import { MAX_PASSWORD, MIN_PASSWORD, RESET_MINUTES } from "../credentials";
import {
  authBasePath,
  clientIpHeader,
  requestLimits,
  validateSubmission,
} from "./endpoints.server";

export type DeliverReset = (message: { to: string; url: string }) => Promise<void>;

type AuthOptions = {
  database: Database;
  baseURL: string;
  secret: string;
  deliver: DeliverReset;
};

// Drizzle errors can include the full query and its bound parameters.
const authEvents = new Set([
  "Failed to create user",
  "User not found",
  "Invalid password",
  "Password not found",
]);

function logAuthEvent(level: string, message: string) {
  const event = authEvents.has(message) ? message : "Authentication request failed";

  if (level === "error") {
    console.error(event);

    return;
  }

  console.warn(event);
}

export function createAuth({ database, baseURL, secret, deliver }: AuthOptions) {
  return betterAuth({
    appName: "Nelcota Agents",
    logger: { level: "warn", log: logAuthEvent },
    database: drizzleAdapter(database, { provider: "pg", transaction: true }),
    baseURL,
    basePath: authBasePath,
    secret,
    verification: { storeIdentifier: "hashed" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      autoSignIn: true,
      minPasswordLength: MIN_PASSWORD,
      maxPasswordLength: MAX_PASSWORD,
      resetPasswordTokenExpiresIn: RESET_MINUTES * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => {
        const link = new URL("/redefinir-senha", baseURL);
        link.hash = token;

        return deliver({ to: user.email, url: link.href });
      },
      password: {
        hash: (password) => Bun.password.hash(password, "argon2id"),
        verify: ({ password, hash }) => Bun.password.verify(password, hash, "argon2id"),
      },
    },
    emailVerification: { sendOnSignUp: false, sendOnSignIn: false },
    advanced: {
      backgroundTasks: {
        handler(task) {
          task.catch(() => console.error("Auth background task failed"));
        },
      },
      disableOriginCheck: false,
      ipAddress: { ipAddressHeaders: [clientIpHeader] },
      useSecureCookies: baseURL.startsWith("https:"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    },
    rateLimit: { enabled: true, customRules: requestLimits },
    hooks: { before: validateSubmission },
    plugins: [admin(), tanstackStartCookies()],
  });
}
