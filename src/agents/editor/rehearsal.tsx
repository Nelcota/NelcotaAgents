import { useState } from "react";

import { Button } from "@/components/ui/button";

import { testAgent } from "../actions";
import type { Editing } from "./draft";

type Outcome = { about: string; text: string; failed: boolean };

const lost = "Falha na conexão. Suas alterações continuam aqui.";

function useRehearsal({ draft: { name, task, instructions } }: Editing, quota: number) {
  const [reported, setReported] = useState({ quota, available: quota });
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const about = JSON.stringify([name, task, instructions]);

  async function run() {
    setPending(true);
    setOutcome(undefined);
    try {
      const reply = await testAgent({ data: { name, task, instructions } });
      if (reply.available !== undefined) {
        setReported({ quota, available: reply.available });
      }

      setOutcome({ about, text: reply.ok ? reply.answer : reply.error, failed: !reply.ok });
    } catch {
      setOutcome({ about, text: lost, failed: true });
    } finally {
      setPending(false);
    }
  }

  // An answer to the previous text would mislead whoever has just changed it.
  const available = reported.quota === quota ? reported.available : quota;

  return { available, pending, run, outcome: outcome?.about === about ? outcome : undefined };
}

function quotaNote(available: number) {
  if (available === 0) {
    return "As execuções de hoje acabaram. Elas voltam à meia-noite de Brasília.";
  }

  return available === 1
    ? "Veja a resposta antes de salvar. Usa a última execução de hoje."
    : `Veja a resposta antes de salvar. Usa 1 das ${available} execuções de hoje.`;
}

export function TryOut({
  editing,
  quota,
  ready,
}: {
  editing: Editing;
  quota: number;
  ready: () => boolean;
}) {
  const { available, pending, run, outcome } = useRehearsal(editing, quota);

  return (
    <div className="editor-part">
      <Button
        type="button"
        className="text-link"
        aria-disabled={pending}
        onClick={() => {
          if (!pending && ready()) {
            run().catch(() => window.location.reload());
          }
        }}
      >
        {pending ? "Testando…" : "Testar agora"}
      </Button>
      <p className="editor-help">{quotaNote(available)}</p>
      <div className="editor-answer" aria-live="polite">
        {outcome !== undefined && (
          <p className={outcome.failed ? "editor-error" : undefined}>{outcome.text}</p>
        )}
      </div>
    </div>
  );
}
