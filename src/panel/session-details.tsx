import type { ReactElement } from "react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { X } from "../icons/navigation";
import { formatDate, type PanelData } from "./model";

type SessionProps = { session: PanelData["sessions"][number]; children: ReactElement };

export function SessionDetails({ session, children }: SessionProps) {
  const { browser, device, current, started } = session;

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="panel-dialog session-details">
        <div className="dialog-title">
          <DialogTitle>Detalhes da sessão</DialogTitle>
          <DialogClose className="icon-action" aria-label="Fechar detalhes">
            <X />
          </DialogClose>
        </div>
        <DialogDescription>
          {current ? "Você está usando esta sessão agora." : "Outra sessão conectada à sua conta."}
        </DialogDescription>
        <dl>
          <div>
            <dt>Navegador</dt>
            <dd>{browser}</dd>
          </div>
          <div>
            <dt>Sistema</dt>
            <dd>{device}</dd>
          </div>
          <div>
            <dt>Início</dt>
            <dd>{formatDate(started, true)} (Brasília)</dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
