import { useHydrated, useRouter } from "@tanstack/react-router";
import {
  type MouseEvent,
  startTransition,
  type SubmitEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { confirmationToken, resetToken } from "../credentials";
import { submitAccess } from "./actions";
import type { ResultKind } from "./result";
import { type AccessProblem, type Mode, prepareSubmission } from "./submission";

// Signing in and out leave the page instead of ending in a message.
const endings: Record<Mode, ResultKind | null> = {
  recover: "recover",
  reset: "reset",
  register: "register",
  login: null,
  account: null,
  confirm: null,
};

function resultOf(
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

function useFormFocus(panel: Mode | "result", problem: AccessProblem) {
  const form = useRef<HTMLFormElement>(null);
  const previous = useRef(panel);

  // This form replaces the link check, so the focus has to follow it.
  useEffect(() => {
    if (previous.current === "reset" || previous.current === "confirm") {
      document.getElementById("title")?.focus({ preventScroll: true });
    }
  }, []);

  useLayoutEffect(() => {
    if (previous.current !== panel) {
      previous.current = panel;
      form.current?.querySelector<HTMLInputElement>("#email")?.focus({ preventScroll: true });
    }
  }, [panel]);

  useEffect(() => {
    if (panel !== "result" && problem !== null) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
    }
  }, [problem, panel]);

  return form;
}

function useSubmission(mode: Mode, token: string) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [state, setState] = useState<AccessProblem | "pending" | "success">(null);
  const [address, setAddress] = useState("");
  const pending = state === "pending";
  const disabled = !hydrated || pending;
  const success = state === "success";
  const problem = pending || success ? null : state;
  const result = hydrated ? resultOf(mode, token, problem, success) : null;

  function clear() {
    if (state !== null && !pending) {
      setState(null);
    }
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (disabled) {
      return;
    }

    const submission = prepareSubmission(mode, new FormData(event.currentTarget), token);

    if ("field" in submission) {
      setState(submission);

      return;
    }

    setState("pending");
    setAddress("body" in submission && "email" in submission.body ? submission.body.email : "");
    submitAccess(submission)
      .then(async (issue) => {
        if (issue !== null) {
          setState(issue);

          return;
        }

        if (endings[mode] !== null) {
          setState("success");

          return;
        }

        await router.navigate({ to: mode === "account" ? "/" : "/painel", replace: true });
        setState(null);
      })
      .catch(() => {
        setState({
          field: "general",
          message: "Não foi possível atualizar a sessão. Recarregue a página.",
        });
      });
  }

  return { pending, disabled, problem, onSubmit, clear, result, address };
}

export function useAccess(initial: Mode, token: string) {
  const [mode, setMode] = useState(initial);
  const submission = useSubmission(mode, token);
  const form = useFormFocus(submission.result === null ? mode : "result", submission.problem);

  function change(next: Mode, event: MouseEvent<HTMLButtonElement>) {
    if (next === "login" && (initial === "reset" || initial === "confirm")) {
      window.location.replace("/");

      return;
    }

    function switchPanel() {
      submission.clear();
      setMode(next);
    }

    if (event.detail === 0) {
      switchPanel();

      return;
    }

    startTransition(switchPanel);
  }

  return { mode, change, form, ...submission };
}
