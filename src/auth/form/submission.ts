import type { z } from "zod";

import {
  confirmationRequest,
  credentials,
  MAX_PASSWORD,
  MIN_PASSWORD,
  recoveryRequest,
  resetRequest,
} from "../credentials";

export type Submission =
  | { mode: "login" | "register"; body: z.output<typeof credentials> }
  | { mode: "account" }
  | { mode: "recover"; body: z.output<typeof recoveryRequest> }
  | { mode: "reset"; body: z.output<typeof resetRequest> }
  | { mode: "confirm"; body: z.output<typeof confirmationRequest> };

export type Mode = Submission["mode"];
export type Problem = {
  field: "email" | "password" | "confirm" | "general" | "token" | "confirmation";
  message: string;
};
export type AccessProblem = Problem | null;
export const invalidLink: Problem = {
  field: "token",
  message: "Este link é inválido ou já expirou.",
};

export const unconfirmed: Problem = {
  field: "confirmation",
  message: "Falta confirmar seu e-mail para entrar.",
};

function invalidEmail(values: FormData): Problem {
  const email = values.get("email");

  return {
    field: "email",
    message:
      typeof email === "string" && email.trim() !== ""
        ? "Use o formato nome@exemplo.com."
        : "Digite seu e-mail.",
  };
}

function invalidPassword(values: FormData): Problem {
  const password = values.get("password");

  if (typeof password !== "string" || password === "") {
    return { field: "password", message: "Digite sua senha." };
  }

  if (password.trim() === "") {
    return { field: "password", message: "A senha não pode ter só espaços." };
  }

  if (password.length > MAX_PASSWORD) {
    return { field: "password", message: `Use no máximo ${MAX_PASSWORD} caracteres.` };
  }

  return { field: "password", message: `Use pelo menos ${MIN_PASSWORD} caracteres.` };
}

function prepareConfirmation(values: FormData, token: string): Submission | Problem {
  const parsed = confirmationRequest.safeParse({ token, password: values.get("password") });

  if (!parsed.success) {
    return parsed.error.issues[0]?.path[0] === "token" ? invalidLink : invalidPassword(values);
  }

  return { mode: "confirm", body: parsed.data };
}

function prepareReset(values: FormData, token: string): Submission | Problem {
  const parsed = resetRequest.safeParse({ token, newPassword: values.get("password") });

  if (!parsed.success) {
    return parsed.error.issues[0]?.path[0] === "token" ? invalidLink : invalidPassword(values);
  }

  if (parsed.data.newPassword !== values.get("confirm")) {
    return { field: "confirm", message: "As senhas não coincidem." };
  }

  return { mode: "reset", body: parsed.data };
}

export function prepareSubmission(
  mode: Mode,
  values: FormData,
  token: string,
): Submission | Problem {
  if (mode === "account") {
    return { mode };
  }

  if (mode === "reset") {
    return prepareReset(values, token);
  }

  if (mode === "confirm") {
    return prepareConfirmation(values, token);
  }

  if (mode === "recover") {
    const parsed = recoveryRequest.safeParse({ email: values.get("email") });

    return parsed.success ? { mode, body: parsed.data } : invalidEmail(values);
  }

  const parsed = credentials.safeParse({
    email: values.get("email"),
    password: values.get("password"),
  });

  if (!parsed.success) {
    return parsed.error.issues[0]?.path[0] === "email"
      ? invalidEmail(values)
      : invalidPassword(values);
  }

  return { mode, body: parsed.data };
}
