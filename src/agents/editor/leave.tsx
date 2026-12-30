import { useBlocker, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { useRef } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

// Going back keeps the page that opened the editor, with its search and filters.
export function useLeave(dirty: boolean) {
  const router = useRouter();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();
  const saved = useRef(false);

  const blocker = useBlocker({
    withResolver: true,
    enableBeforeUnload: () => dirty && !saved.current,
    shouldBlockFn: ({ current, next }) => {
      const before = JSON.stringify([current.pathname, keys(current.search)]);

      // Settings open over this page, which stays as it is underneath.
      return (
        dirty && !saved.current && before !== JSON.stringify([next.pathname, keys(next.search)])
      );
    },
  });

  function list() {
    navigate({ to: "/painel", search: { aba: "agentes" }, replace: true }).catch(() =>
      window.location.assign("/painel?aba=agentes"),
    );
  }

  function back() {
    if (canGoBack && router.state.location.state.openedEditor === true) {
      router.history.back();

      return;
    }

    list();
  }

  return {
    blocker,
    back,
    list,
    release() {
      saved.current = true;
    },
  };
}

function keys(search: object) {
  const { aba, agente, criar, editar } = { ...blank, ...search };

  return [aba, agente, criar, editar];
}

const blank: Partial<Record<"aba" | "agente" | "criar" | "editar", unknown>> = {};

export function LeaveDialog({ blocker }: { blocker: ReturnType<typeof useLeave>["blocker"] }) {
  return (
    <AlertDialog
      open={blocker.status === "blocked"}
      onOpenChange={(open) => {
        if (!open) {
          blocker.reset?.();
        }
      }}
    >
      <AlertDialogContent className="panel-dialog session-details agent-confirm">
        <AlertDialogTitle>Sair sem salvar?</AlertDialogTitle>
        <AlertDialogDescription>O que você mudou neste agente será perdido.</AlertDialogDescription>
        <div className="panel-actions">
          <AlertDialogCancel className="ag-btn panel-primary">Continuar editando</AlertDialogCancel>
          <Button type="button" size="agent" onClick={() => blocker.proceed?.()}>
            Sair sem salvar
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
