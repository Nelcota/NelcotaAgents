import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import type { Profile } from "./model";
import { AgentPortrait } from "./portrait";
import { useAgentAction } from "./use-action";

type Props = { agent: Profile; children: ReactNode; removed: () => void };

export function RemoveAgent({ agent, children, removed }: Props) {
  const { send, pending, error } = useAgentAction();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>

      <AlertDialogContent
        className="panel-dialog session-details agent-confirm"
        aria-busy={pending}
        onEscapeKeyDown={(event) => {
          if (pending) {
            event.preventDefault();
          }
        }}
      >
        <div className="agent-confirm-title">
          <AgentPortrait look={agent.appearance} />
          <AlertDialogTitle>Excluir {agent.name}?</AlertDialogTitle>
        </div>
        <AlertDialogDescription>
          A rotina e todo o histórico serão apagados. Essa ação é permanente.
        </AlertDialogDescription>
        {error !== "" && <p role="alert">{error}</p>}
        <div className="panel-actions">
          <AlertDialogCancel className="ag-btn" disabled={pending}>
            Cancelar
          </AlertDialogCancel>
          <Button
            size="agent"
            variant="primary"
            type="button"
            disabled={pending}
            onClick={() => send({ action: "remove", id: agent.id }, removed)}
          >
            {pending ? "Excluindo…" : "Excluir agente"}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
