import { client } from "../client";
import { answerFailure, requestFailure } from "../failure";
import {
  type AccessProblem,
  invalidLink,
  type Mode,
  type Problem,
  type Submission,
  unconfirmed,
} from "./submission";

const TIMEOUT_MS = 15000;

function failure(
  { status, code }: { status: number; code?: string | undefined },
  mode: Mode,
): Problem {
  if (mode === "login" && status === 401) {
    return { field: "password", message: "E-mail ou senha incorretos." };
  }

  if (mode === "login" && code === "EMAIL_NOT_VERIFIED") {
    return unconfirmed;
  }

  if (mode === "login" && status === 403) {
    return { field: "general", message: "Acesso indisponível. Fale com o administrador." };
  }

  if (mode === "reset" && status === 400) {
    return invalidLink;
  }

  return { field: "general", message: answerFailure(status) };
}

function send(submission: Submission) {
  const fetchOptions = { signal: AbortSignal.timeout(TIMEOUT_MS) };

  if (submission.mode === "account") {
    return client.signOut({ fetchOptions });
  }

  if (submission.mode === "recover") {
    return client.requestPasswordReset({ ...submission.body, fetchOptions });
  }

  if (submission.mode === "reset") {
    return client.resetPassword({ ...submission.body, fetchOptions });
  }

  const login = { ...submission.body, rememberMe: false, fetchOptions };

  return submission.mode === "register"
    ? client.signUp.email({ ...login, name: login.email })
    : client.signIn.email(login);
}

export async function submitAccess(submission: Submission): Promise<AccessProblem> {
  try {
    const { error } = await send(submission);

    return error === null ? null : failure(error, submission.mode);
  } catch (reason) {
    return { field: "general", message: requestFailure(reason) };
  }
}

export async function resendConfirmation(email: string): Promise<string | null> {
  try {
    const { error } = await client.sendVerificationEmail({
      email,
      fetchOptions: { signal: AbortSignal.timeout(TIMEOUT_MS) },
    });

    return error === null ? null : answerFailure(error.status);
  } catch (reason) {
    return requestFailure(reason);
  }
}
