import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint, verifyEmail } from "better-auth/api";

import { confirmationRequest, resetLinkRequest } from "../credentials";

// Tokens arrive in the body, so they never reach the address bar or the access logs.
const checkResetLink = createAuthEndpoint(
  "/check-reset-link",
  { method: "POST", body: resetLinkRequest },
  async (ctx) => {
    const link = await ctx.context.internalAdapter.findVerificationValue(
      `reset-password:${ctx.body.token}`,
    );

    if (link === null || link.expiresAt < new Date()) {
      throw new APIError("BAD_REQUEST", { message: "Invalid link" });
    }

    return ctx.json({ status: true });
  },
);

const confirmEmail = createAuthEndpoint(
  "/confirm-email",
  { method: "POST", body: confirmationRequest },
  async (ctx) => {
    await verifyEmail({ query: { token: ctx.body.token }, context: ctx.context });

    return ctx.json({ status: true });
  },
);

export const emailLinks = {
  id: "email-links",
  endpoints: { checkResetLink, confirmEmail },
} satisfies BetterAuthPlugin;
