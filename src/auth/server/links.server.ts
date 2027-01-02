import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { verifyJWT } from "better-auth/crypto";
import { z } from "zod";

import {
  confirmationLinkRequest,
  confirmationRequest,
  emailSchema,
  resetLinkRequest,
} from "../credentials";

const confirmationPayload = z.object({ email: emailSchema, userId: z.string().min(1) });

function refuseLink() {
  return new APIError("BAD_REQUEST", { message: "Invalid link" });
}

async function readConfirmation(token: string, secret: string) {
  const parsed = confirmationPayload.safeParse(await verifyJWT(token, secret));

  if (!parsed.success) {
    throw refuseLink();
  }

  return parsed.data;
}

// Tokens arrive in the body, so they never reach the address bar or the access logs.
const checkResetLink = createAuthEndpoint(
  "/check-reset-link",
  { method: "POST", body: resetLinkRequest },
  async (ctx) => {
    const link = await ctx.context.internalAdapter.findVerificationValue(
      `reset-password:${ctx.body.token}`,
    );

    if (link === null || link.expiresAt < new Date()) {
      throw refuseLink();
    }

    return ctx.json({ status: true });
  },
);

const checkConfirmationLink = createAuthEndpoint(
  "/check-confirmation-link",
  { method: "POST", body: confirmationLinkRequest },
  async (ctx) => {
    const { email } = await readConfirmation(ctx.body.token, ctx.context.secret);

    return ctx.json({ email });
  },
);

// The link proves who reads the mailbox and the password proves who created the account. Without
// both, someone could register another person's address and wait for the owner to confirm it.
const confirmEmail = createAuthEndpoint(
  "/confirm-email",
  { method: "POST", body: confirmationRequest },
  async (ctx) => {
    const { internalAdapter, password, secret } = ctx.context;
    const { email, userId } = await readConfirmation(ctx.body.token, secret);
    const found = await internalAdapter.findUserByEmail(email, { includeAccounts: true });

    if (found === null || found.user.id !== userId) {
      throw refuseLink();
    }

    const hash = found.accounts.find(({ providerId }) => providerId === "credential")?.password;

    if (hash == null || !(await password.verify({ hash, password: ctx.body.password }))) {
      throw new APIError("UNAUTHORIZED", { message: "Invalid password" });
    }

    const user = await internalAdapter.updateUser(userId, { emailVerified: true });
    const session = await internalAdapter.createSession(userId, true);
    await setSessionCookie(ctx, { session, user }, true);

    return ctx.json({ status: true });
  },
);

export const emailLinks = {
  id: "email-links",
  endpoints: { checkResetLink, checkConfirmationLink, confirmEmail },
} satisfies BetterAuthPlugin;
