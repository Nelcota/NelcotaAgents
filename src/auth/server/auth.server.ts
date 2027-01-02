import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { admin } from "better-auth/plugins/admin";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { eq } from "drizzle-orm";

import type { Database } from "../../database/client.server";
import * as tables from "../../database/schema/auth";
import { CONFIRMATION_MINUTES, MAX_PASSWORD, MIN_PASSWORD, RESET_MINUTES } from "../credentials";
import {
  authBasePath,
  clientIpHeader,
  requestLimits,
  validateSubmission,
} from "./endpoints.server";
import { emailLinks } from "./links.server";

export type Message = { kind: "reset" | "confirmation" | "existing"; to: string; url: string };
export type Deliver = (message: Message) => Promise<void>;

type AuthOptions = {
  database: Database;
  baseURL: string;
  secret: string;
  deliver: Deliver;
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

function linkTo(path: string, baseURL: string, token: string) {
  const link = new URL(path, baseURL);
  link.hash = token;

  return link.href;
}

type SignUpAnswer = NonNullable<
  NonNullable<BetterAuthOptions["emailAndPassword"]>["customSyntheticUser"]
>;

// Without the fields of the admin plugin, the answer would reveal that the account exists.
const pretendNewUser: SignUpAnswer = ({ coreFields, additionalFields, id }) => ({
  ...coreFields,
  role: "user",
  banned: false,
  banReason: null,
  banExpires: null,
  ...additionalFields,
  id,
});

// Asking for another link waits for the delivery in the library. A slow or failed one would then
// tell apart the addresses that are waiting for confirmation from all the others.
function deliverApart(deliver: Deliver, message: Message) {
  deliver(message).catch(() => console.error("Confirmation email failed"));

  return Promise.resolve();
}

async function markConfirmed(database: Database, userId: string) {
  await database.update(tables.user).set({ emailVerified: true }).where(eq(tables.user.id, userId));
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
      requireEmailVerification: true,
      autoSignIn: false,
      customSyntheticUser: pretendNewUser,
      // The screen answers the same for new and known addresses, so only the owner learns this.
      onExistingUserSignUp: ({ user }) =>
        deliver({ kind: "existing", to: user.email, url: baseURL }),
      minPasswordLength: MIN_PASSWORD,
      maxPasswordLength: MAX_PASSWORD,
      resetPasswordTokenExpiresIn: RESET_MINUTES * 60,
      revokeSessionsOnPasswordReset: true,
      // The link came from the mailbox, so it proves the same as a confirmation.
      onPasswordReset: ({ user }) => markConfirmed(database, user.id),
      sendResetPassword: ({ user, token }) =>
        deliver({
          kind: "reset",
          to: user.email,
          url: linkTo("/redefinir-senha", baseURL, token),
        }),
      password: {
        hash: (password) => Bun.password.hash(password, "argon2id"),
        verify: ({ password, hash }) => Bun.password.verify(password, hash, "argon2id"),
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: false,
      expiresIn: CONFIRMATION_MINUTES * 60,
      sendVerificationEmail: ({ user, token }) =>
        deliverApart(deliver, {
          kind: "confirmation",
          to: user.email,
          url: linkTo("/confirmar-email", baseURL, token),
        }),
    },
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
    plugins: [admin(), emailLinks, tanstackStartCookies()],
  });
}
