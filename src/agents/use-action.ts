import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { manageAgent } from "./actions";
import type { Command } from "./model";

export function useAgentAction() {
  const navigate = useNavigate();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(
    command: Exclude<Command, { action: "history" }>,
    done?: (runId?: string) => void,
  ) {
    setPending(true);
    setError("");
    try {
      const reply = await manageAgent({ data: command });
      if (!reply.ok) {
        setError(reply.error);

        return;
      }

      if (command.action !== "run") {
        await router.invalidate();
      }

      if (command.action === "save" || command.action === "remove") {
        await navigate({
          to: "/painel",
          search: { aba: "agentes", agente: command.action === "save" ? reply.id : undefined },
        });
      }

      done?.(reply.runId);
    } catch {
      setError("Falha na conexão. Atualize a página antes de tentar de novo.");
    } finally {
      setPending(false);
    }
  }

  function send(command: Parameters<typeof submit>[0], done?: (runId?: string) => void) {
    submit(command, done).catch(() => setError("Falha ao concluir a operação."));
  }

  return { pending, send, error, setError };
}
