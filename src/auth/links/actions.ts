import { client } from "../client";
import { confirmationLinkAnswer, confirmationToken, resetToken } from "../credentials";
import { answerFailure } from "../failure";

export type LinkAnswer =
  | { kind: "accepted"; email: string | null }
  | { kind: "refused" }
  | { kind: "problem"; message: string };

const refused: LinkAnswer = { kind: "refused" };

const TIMEOUT_MS = 15000;

async function ask(path: string, token: string, signal: AbortSignal): Promise<LinkAnswer> {
  const { data: reply, error } = await client.$fetch(path, {
    method: "POST",
    body: { token },
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });

  if (error === null) {
    return { kind: "accepted", email: confirmationLinkAnswer.safeParse(reply).data?.email ?? null };
  }

  return error.status === 400 ? refused : { kind: "problem", message: answerFailure(error.status) };
}

export function checkResetLink(token: string, signal: AbortSignal): Promise<LinkAnswer> {
  return resetToken.safeParse(token).success
    ? ask("/check-reset-link", token, signal)
    : Promise.resolve(refused);
}

export function checkConfirmationLink(token: string, signal: AbortSignal): Promise<LinkAnswer> {
  return confirmationToken.safeParse(token).success
    ? ask("/check-confirmation-link", token, signal)
    : Promise.resolve(refused);
}
