import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Ellipsis, LogOut } from "../icons/navigation";
import { Ban, ShieldCheck } from "../icons/people";
import { manageUser } from "./actions";
import type { Member, UserAction } from "./model";

type Action = UserAction["action"];
type Intent = { member: Member; action: Action };

const copy = {
  block: {
    label: "Bloquear usuário",
    detail: "Todas as sessões serão encerradas. A conta ficará sem acesso até ser desbloqueada.",
    done: "Usuário bloqueado.",
  },
  unblock: {
    label: "Desbloquear usuário",
    detail: "A conta poderá entrar novamente com a senha cadastrada.",
    done: "Usuário desbloqueado.",
  },
  revoke: {
    label: "Encerrar sessões",
    detail: "A conta será desconectada de todos os dispositivos e poderá entrar novamente.",
    done: "Sessões encerradas.",
  },
};

export function UserMenu({ member, choose }: { member: Member; choose: (intent: Intent) => void }) {
  const action = member.blocked ? "unblock" : "block";
  const Icon = member.blocked ? ShieldCheck : Ban;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="icon-action" aria-label={`Opções de ${member.email}`}>
        <Ellipsis aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={4}
        collisionPadding={12}
        className="panel-dialog user-menu"
      >
        <DropdownMenuGroup>
          <DropdownMenuItem disabled={member.self} onSelect={() => choose({ member, action })}>
            <Icon aria-hidden="true" />
            {copy[action].label}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => choose({ member, action: "revoke" })}>
            <LogOut aria-hidden="true" />
            {copy.revoke.label}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {member.self && (
          <DropdownMenuLabel className="self-note">
            Você não pode bloquear sua própria conta.
          </DropdownMenuLabel>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type ConfirmProps = {
  intent: Intent;
  close: (message?: string, auditFailed?: boolean) => void;
};

function Confirm({ intent, close }: ConfirmProps) {
  const { member, action } = intent;
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const text = copy[action];

  async function confirm() {
    setPending(true);
    setError("");
    try {
      const result = await manageUser({ data: { userId: member.id, action } });
      if (result.signedOut || !result.ok) {
        window.location.replace("/");

        return;
      }

      await router.invalidate({ sync: true });
      close(text.done, "auditFailed" in result && result.auditFailed === true);
    } catch {
      setError("Não foi possível confirmar a alteração. Atualize a página e tente novamente.");
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) {
          close();
        }
      }}
    >
      <DialogContent className="panel-dialog session-details user-confirm" aria-busy={pending}>
        <DialogTitle>{text.label}?</DialogTitle>
        <DialogDescription>
          <strong>{member.email}</strong>
          {member.self ? "Você sairá de todos os dispositivos, inclusive deste." : text.detail}
        </DialogDescription>
        {error !== "" && <p role="alert">{error}</p>}
        <div className="panel-actions">
          <DialogClose className="panel-secondary" disabled={pending}>
            Cancelar
          </DialogClose>
          <Button
            type="button"
            variant="primary"
            disabled={pending}
            onClick={() => {
              confirm().catch(() => setPending(false));
            }}
          >
            {pending ? "Aguarde…" : text.label}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function useUserActions() {
  const [intent, setIntent] = useState<Intent | null>(null);

  const choose = setIntent;

  function close(message = "", auditFailed = false) {
    if (auditFailed) {
      toast.warning(`${message} Não foi possível salvar o registro de auditoria.`);
    }

    if (message !== "" && !auditFailed) {
      toast.success(message);
    }

    setIntent(null);
  }

  const confirmation = intent !== null && <Confirm intent={intent} close={close} />;

  return { choose, confirmation };
}
