import { client } from "../client";
import {
  type AccessProblem,
  invalidLink,
  type Mode,
  type Problem,
  type Submission,
} from "./submission";

const unavailable = "Falha na conexão. Tente novamente.";

function failure(status: number, mode: Mode): Problem {
  if (status === 429) {
    return { field: "general", message: "Muitas tentativas. Aguarde um minuto." };
  }

  if (mode === "register" && status === 422) {
    return { field: "email", message: "E-mail já cadastrado. Faça login." };
  }

  if (mode === "login" && status === 401) {
    return {
      field: "password",
      message: "E-mail ou senha incorretos.",
    };
  }

  if (mode === "login" && status === 403) {
    return { field: "general", message: "Acesso indisponível. Fale com o administrador." };
  }

  if (mode === "reset" && status === 400) {
    return invalidLink;
  }

  return { field: "general", message: unavailable };
}

function send(submission: Submission) {
  const fetchOptions = { signal: AbortSignal.timeout(15000) };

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

    return error === null ? null : failure(error.status, submission.mode);
  } catch {
    return { field: "general", message: unavailable };
  }
}
