import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Avatar as AvatarRoot, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { client } from "../../auth/client";
import { LogOut, Settings } from "../../icons/navigation";
import { displayName, type PanelData, panelTarget } from "../model";

const SIGN_OUT_TIMEOUT_MS = 15000;

type Account = Pick<PanelData, "name" | "email">;

export function Avatar({ account }: { account: Account }) {
  const initials = displayName(account)
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

  return (
    <AvatarRoot className="account-avatar" aria-hidden="true">
      <AvatarFallback>{initials}</AvatarFallback>
    </AvatarRoot>
  );
}

function useSignOut() {
  const [pending, setPending] = useState(false);

  async function leave() {
    const signal = AbortSignal.timeout(SIGN_OUT_TIMEOUT_MS);
    const result = await client.signOut({ fetchOptions: { signal } });
    if (result.error !== null) {
      throw new Error("Sign out was refused");
    }

    window.location.replace("/");
  }

  function signOut() {
    setPending(true);
    leave().catch(() => {
      setPending(false);
      toast.error("Não foi possível sair. Tente de novo.");
    });
  }

  return { pending, signOut };
}

export function AccountMenu({ account }: { account: Account }) {
  const { pending, signOut } = useSignOut();
  const name = displayName(account);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="nav-item" title={`Minha conta: ${name}`}>
        <Avatar account={account} />
        <span className="nav-label">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="panel-dialog stage-menu nav-menu"
        side="top"
        align="start"
        sideOffset={10}
        collisionPadding={8}
        aria-label="Minha conta"
      >
        <DropdownMenuItem asChild>
          <Link {...panelTarget("configuracoes")} aria-haspopup="dialog">
            <Settings /> <strong>Configurações</strong>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={pending} onSelect={signOut}>
          <LogOut /> <strong>Sair</strong>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// In the drawer there is room for the e-mail, and no menu opens over another.
export function AccountRow({ account }: { account: Account }) {
  const { pending, signOut } = useSignOut();

  return (
    <div className="nav-account">
      <Link
        {...panelTarget("configuracoes")}
        aria-haspopup="dialog"
        className="identity"
        aria-label="Configurações da conta"
      >
        <Avatar account={account} />
        <span className="nav-label">
          <strong>{displayName(account)}</strong>
          <span>{account.email}</span>
        </span>
      </Link>
      <Button
        type="button"
        size="icon"
        aria-label="Sair da conta"
        title="Sair da conta"
        disabled={pending}
        onClick={signOut}
      >
        <LogOut />
      </Button>
    </div>
  );
}
