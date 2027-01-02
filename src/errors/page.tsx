import { useHydrated, useLocation } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

import { Frame } from "../auth/frame";
import { Notice } from "../auth/notice";

export function NotFound() {
  return (
    <Frame pose="shrug">
      <Notice
        code="404"
        title="Página não encontrada"
        detail="O endereço não existe ou mudou de lugar."
      >
        <Button variant="access" asChild>
          <a href="/">Voltar ao início</a>
        </Button>
      </Notice>
    </Frame>
  );
}

function Retry() {
  return (
    <Button type="button" variant="access" onClick={() => window.location.reload()}>
      Tentar novamente
    </Button>
  );
}

export function LoadFailure() {
  const offline = useHydrated() && !navigator.onLine;
  const insideAccount = useLocation({ select: ({ pathname }) => pathname === "/painel" });

  if (offline) {
    return (
      <Frame pose="apart">
        <Notice title="Sem internet" detail="Verifique sua conexão e tente novamente.">
          <Retry />
        </Notice>
      </Frame>
    );
  }

  return (
    <Frame pose="limp">
      <Notice
        code="500"
        title={insideAccount ? "Sua conta não abriu" : "Algo deu errado"}
        detail="O problema é do nosso lado. Tente novamente em instantes."
      >
        <Retry />
      </Notice>
    </Frame>
  );
}
