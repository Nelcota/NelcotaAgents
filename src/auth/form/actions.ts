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

const blocked: Problem = {
  field: "general",
  message: "Acesso indisponível. Fale com o administrador.",
};

const refusals: Partial<Record<Mode, Record<number, Problem>>> = {
  login: { 401: { field: "password", message: "E-mail ou senha incorretos." }, 403: blocked },
  confirm: {
    400: invalidLink,
    401: { field: "password", message: "Senha incorreta." },
    403: blocked,
  },
  reset: { 400: invalidLink },
};

function failure(
  { status, code }: { status: number; code?: string | undefined },
  mode: Mode,
): Problem {
  if (code === "EMAIL_NOT_VERIFIED") {
    return unconfirmed;
  }

  return refusals[mode]?.[status] ?? { field: "general", message: answerFailure(status) };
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

  if (submission.mode === "confirm") {
    return client.$fetch("/confirm-email", {
      method: "POST",
      body: submission.body,
      ...fetchOptions,
    });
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
