import { APIError, createAuthMiddleware } from "better-auth/api";
import { z } from "zod";

import {
  confirmationLinkRequest,
  confirmationRequest,
  credentials,
  MAX_EMAIL,
  passwordChange,
  profileRequest,
  recoveryRequest,
  resetLinkRequest,
  resetRequest,
} from "../credentials";

const sessionFields = {
  ...credentials.shape,
  rememberMe: z.literal(false).default(false),
};
const name = z.string().trim().min(1).max(MAX_EMAIL);
const registration = z.strictObject({ ...sessionFields, name });
// Existing callers may reuse the registration payload when signing in.
const login = z.strictObject({ ...sessionFields, name: name.optional() });

const submissions = new Map<string, { schema: z.ZodType; max: number }>([
  ["/sign-up/email", { schema: registration, max: 10 }],
  ["/sign-in/email", { schema: login, max: 10 }],
  ["/request-password-reset", { schema: recoveryRequest, max: 3 }],
  ["/check-reset-link", { schema: resetLinkRequest, max: 10 }],
  ["/reset-password", { schema: resetRequest, max: 6 }],
  ["/send-verification-email", { schema: recoveryRequest, max: 3 }],
  ["/check-confirmation-link", { schema: confirmationLinkRequest, max: 10 }],
  ["/confirm-email", { schema: confirmationRequest, max: 10 }],
  ["/update-user", { schema: profileRequest, max: 10 }],
  ["/change-password", { schema: passwordChange, max: 6 }],
  ["/revoke-other-sessions", { schema: z.strictObject({}).default({}), max: 5 }],
]);

export const authBasePath = "/api/auth";
export const clientIpHeader = "x-client-ip";
export const requestLimits = Object.fromEntries(
  Array.from(submissions, ([path, rule]) => [path, { window: 60, max: rule.max }]),
);

export function isAuthRequest(method: string, pathname: string) {
  if (!pathname.startsWith(authBasePath + "/")) {
    return false;
  }

  const path = pathname.slice(authBasePath.length);

  if (method === "GET") {
    return path === "/get-session";
  }

  return method === "POST" && (path === "/sign-out" || submissions.has(path));
}

export const validateSubmission = createAuthMiddleware(async (ctx) => {
  const rule = submissions.get(ctx.path);

  if (rule === undefined) {
    return;
  }

  const parsed = await rule.schema.safeParseAsync(ctx.body);

  if (!parsed.success) {
    throw new APIError("BAD_REQUEST", { message: "Invalid credentials" });
  }

  return { context: { body: parsed.data } };
});
