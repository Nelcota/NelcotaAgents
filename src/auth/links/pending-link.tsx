import { Button } from "@/components/ui/button";

import { Notice } from "../notice";

type PendingLinkProps = { problem: string | null; retry: () => void };

export function PendingLink({ problem, retry }: PendingLinkProps) {
  if (problem === null) {
    return (
      <Notice key="checking" title="Conferindo o link" detail="Só um instante." takesFocus={false}>
        <noscript>Ative o JavaScript para conferir o link.</noscript>
      </Notice>
    );
  }

  return (
    <Notice key="problem" title="Não deu para conferir" detail={problem}>
      <Button type="button" variant="access" onClick={retry}>
        Tentar novamente
      </Button>
    </Notice>
  );
}
