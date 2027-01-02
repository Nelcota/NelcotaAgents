import { z } from "zod";

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 128;
export const MAX_EMAIL = 254;
export const MAX_NAME = 80;

export const emailSchema = z.string().trim().max(MAX_EMAIL).pipe(z.email());
export const passwordSchema = z.string().min(MIN_PASSWORD).max(MAX_PASSWORD).regex(/\S/);
export const credentials = z.object({ email: emailSchema, password: passwordSchema });
export const profileRequest = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .max(MAX_NAME)
    .regex(/^[^\p{Cc}]+$/u),
});
export const passwordChange = z
  .strictObject({
    currentPassword: passwordSchema,
    newPassword: passwordSchema,
    revokeOtherSessions: z.literal(true),
  })
  .refine(({ currentPassword, newPassword }) => currentPassword !== newPassword);
export const recoveryRequest = z.strictObject({ email: emailSchema });
export const resetToken = z
  .string()
  .length(24)
  .regex(/^[a-zA-Z0-9]+$/);
export const resetRequest = z.strictObject({ token: resetToken, newPassword: passwordSchema });
export const resetLinkRequest = z.strictObject({ token: resetToken });
export const MAX_CONFIRMATION = 1024;
export const confirmationToken = z
  .string()
  .max(MAX_CONFIRMATION)
  .regex(/^[\w-]+\.[\w-]+\.[\w-]+$/);
export const confirmationLinkRequest = z.strictObject({ token: confirmationToken });
export const confirmationLinkAnswer = z.object({ email: emailSchema });
export const confirmationRequest = z.strictObject({
  token: confirmationToken,
  password: passwordSchema,
});
export const RESET_MINUTES = 15;
export const CONFIRMATION_MINUTES = 60;
