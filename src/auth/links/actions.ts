import { client } from "../client";
import { confirmationToken, resetToken } from "../credentials";
import { answerFailure } from "../failure";

export type LinkAnswer = "accepted" | "refused" | { message: string };

const TIMEOUT_MS = 15000;

async function ask(path: string, token: string, signal: AbortSignal): Promise<LinkAnswer> {
  const { error } = await client.$fetch(path, {
    method: "POST",
    body: { token },
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });

  if (error === null) {
    return "accepted";
  }

  return error.status === 400 || error.status === 401
    ? "refused"
    : { message: answerFailure(error.status) };
}

export function checkResetLink(token: string, signal: AbortSignal): Promise<LinkAnswer> {
  return resetToken.safeParse(token).success
    ? ask("/check-reset-link", token, signal)
    : Promise.resolve("refused");
}

export function confirmEmail(token: string, signal: AbortSignal): Promise<LinkAnswer> {
  return confirmationToken.safeParse(token).success
    ? ask("/confirm-email", token, signal)
    : Promise.resolve("refused");
}
