import { useState } from "react";

import { Button } from "@/components/ui/button";

import { resendConfirmation } from "./actions";

const labels = { idle: "Enviar de novo", pending: "Enviando…", sent: "Enviar de novo" };

export function Resend({ email }: { email: string }) {
  const [state, setState] = useState<keyof typeof labels | { problem: string }>("idle");
  const failed = typeof state === "object";

  function send() {
    setState("pending");
    resendConfirmation(email)
      .then((problem) => setState(problem === null ? "sent" : { problem }))
      .catch(() => setState({ problem: "Recarregue a página e tente de novo." }));
  }

  return (
    <div className="resend">
      <p className="switch">
        <Button type="button" onClick={send} disabled={state === "pending"}>
          {failed ? labels.idle : labels[state]}
        </Button>
      </p>
      <output>
        {state === "sent" && "Se ainda falta confirmar, um novo link está a caminho."}
      </output>
      {failed && <p role="alert">{state.problem}</p>}
    </div>
  );
}
