import { type ReactNode, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { resendConfirmation } from "./actions";

const REST_MS = 30000;
const labels = { idle: "Enviar de novo", pending: "Enviando…", sent: "Enviado" };

type Sending = keyof typeof labels;

export function Resend({ email, children }: { email: string; children?: ReactNode }) {
  const [state, setState] = useState<Sending>("idle");
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (state !== "sent") {
      return;
    }

    const rest = setTimeout(() => setState("idle"), REST_MS);

    return () => clearTimeout(rest);
  }, [state]);

  function settle(issue: string | null) {
    setProblem(issue);
    setState(issue === null ? "sent" : "idle");
  }

  function send() {
    setState("pending");
    setProblem(null);
    resendConfirmation(email)
      .then(settle)
      .catch(() => settle("Tente de novo em instantes."));
  }

  return (
    <div className="resend">
      <p className="switch">
        <Button type="button" onClick={send} disabled={state !== "idle"}>
          {labels[state]}
        </Button>
        {children}
      </p>
      <output>
        {state === "sent" && "Se ainda falta confirmar, um novo link está a caminho."}
      </output>
      {problem !== null && <p role="alert">{problem}</p>}
    </div>
  );
}
