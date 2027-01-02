import { type ErrorComponentProps, useHydrated, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { lostConnection } from "../auth/failure";
import { Frame } from "../auth/frame";
import { Notice } from "../auth/notice";

export function NotFound() {
  return (
    <Frame withHands={false}>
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

// Reloading without a connection would replace this page with the one of the browser.
function Offline() {
  const [stillOffline, setStillOffline] = useState(false);

  useEffect(() => {
    const back = () => window.location.reload();
    window.addEventListener("online", back);

    return () => window.removeEventListener("online", back);
  }, []);

  function retry() {
    if (!navigator.onLine) {
      setStillOffline(true);

      return;
    }

    window.location.reload();
  }

  return (
    <Frame withHands={false}>
      <Notice title="Sem internet" detail="Verifique sua conexão e tente novamente.">
        <Button type="button" variant="access" onClick={retry}>
          Tentar novamente
        </Button>
        <output className="offline-status">{stillOffline && "Ainda sem internet."}</output>
      </Notice>
    </Frame>
  );
}

export function LoadFailure({ error }: ErrorComponentProps) {
  const offline = useHydrated() && (!navigator.onLine || lostConnection(error));
  const insideAccount = useLocation({ select: ({ pathname }) => pathname === "/painel" });

  if (offline) {
    return <Offline />;
  }

  return (
    <Frame withHands={false}>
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
