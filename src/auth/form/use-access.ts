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

import { resetToken } from "../credentials";
import { submitAccess } from "./actions";
import { type AccessProblem, type Mode, prepareSubmission } from "./submission";

function recoveryNotice(
  mode: Mode,
  token: string,
  problem: AccessProblem,
  success: boolean,
): "invalid" | "recover" | "reset" | null {
  if (mode === "reset" && (problem?.field === "token" || !resetToken.safeParse(token).success)) {
    return "invalid";
  }

  if (success && (mode === "recover" || mode === "reset")) {
    return mode;
  }

  return null;
}

function useFormFocus(panel: Mode | "notice", problem: AccessProblem) {
  const form = useRef<HTMLFormElement>(null);
  const previous = useRef(panel);

  useLayoutEffect(() => {
    if (previous.current !== panel) {
      previous.current = panel;
      form.current?.querySelector<HTMLInputElement>("#email")?.focus({ preventScroll: true });
    }
  }, [panel]);

  useEffect(() => {
    if (panel === "notice") {
      document.getElementById("title")?.focus();

      return;
    }

    if (problem !== null) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
    }
  }, [problem, panel]);

  return form;
}

function useSubmission(mode: Mode, token: string) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [state, setState] = useState<AccessProblem | "pending" | "success">(null);
  const pending = state === "pending";
  const disabled = !hydrated || pending;
  const success = state === "success";
  const problem = pending || success ? null : state;
  const notice = hydrated ? recoveryNotice(mode, token, problem, success) : null;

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
    submitAccess(submission)
      .then(async (issue) => {
        if (issue !== null) {
          setState(issue);

          return;
        }

        if (mode === "recover" || mode === "reset") {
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

  return { pending, disabled, problem, onSubmit, clear, notice };
}

export function useAccess(initial: Mode, token: string) {
  const [mode, setMode] = useState(initial);
  const submission = useSubmission(mode, token);
  const form = useFormFocus(submission.notice === null ? mode : "notice", submission.problem);

  function change(next: Mode, event: MouseEvent<HTMLButtonElement>) {
    if (next === "login" && initial === "reset") {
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
