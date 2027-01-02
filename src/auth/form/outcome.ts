import { confirmationToken, resetToken } from "../credentials";
import type { ResultKind } from "./result";
import type { AccessProblem, Mode } from "./submission";

// Signing in and out leave the page instead of ending in a message.
export const endings: Record<Mode, ResultKind | null> = {
  recover: "recover",
  reset: "reset",
  register: "register",
  login: null,
  account: null,
  confirm: null,
};

export function resultOf(
  mode: Mode,
  token: string,
  problem: AccessProblem,
  success: boolean,
): ResultKind | null {
  if (mode === "reset" && !resetToken.safeParse(token).success) {
    return "invalid";
  }

  if (mode === "confirm" && !confirmationToken.safeParse(token).success) {
    return "expired";
  }

  switch (problem?.field) {
    case "token":
      return mode === "confirm" ? "expired" : "invalid";
    case "confirmation":
      return "unconfirmed";
    default:
      return success ? endings[mode] : null;
  }
}
