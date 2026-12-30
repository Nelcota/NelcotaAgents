import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { manageAgent } from "./actions";
import type { Command, Reply } from "./model";

type Done = (reply: Extract<Reply, { ok: true }>) => void;

export function useAgentAction() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(command: Exclude<Command, { action: "history" }>, done?: Done) {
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

      done?.(reply);
    } catch {
      setError("Falha na conexão. Atualize a página antes de tentar de novo.");
    } finally {
      setPending(false);
    }
  }

  function send(command: Parameters<typeof submit>[0], done?: Done) {
    submit(command, done).catch(() => setError("Falha ao concluir a operação."));
  }

  return { pending, send, error };
}
