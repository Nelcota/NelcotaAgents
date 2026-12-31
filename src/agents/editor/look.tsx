import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { castFrom, isCast, randomCast } from "../cast/design";
import { CastOptions } from "../cast/options";
import { DownloadMascot, Mascot } from "../flower/toy";
import type { Look } from "../model";

type Props = { look: Look; choose: (look: Look) => void };

function Wardrobe({ look, choose }: Props) {
  const [trial, setTrial] = useState(look);

  return (
    <>
      <div className="wardrobe">
        <div className="wardrobe-preview">
          <Mascot look={trial} resolution={440} />
          <div>
            <Button type="button" className="text-link" onClick={() => setTrial(randomCast())}>
              Sortear
            </Button>
            <DownloadMascot look={trial} />
          </div>
        </div>
        <div>
          {!isCast(trial) && (
            <p className="toy-notice">
              Esta flor é de uma versão anterior. Ao mudar qualquer opção, ela vira a nova Flora,
              sem os acessórios que deixaram de existir. Use Cancelar para voltar.
            </p>
          )}
          <CastOptions look={isCast(trial) ? trial : castFrom(trial)} change={setTrial} />
        </div>
      </div>
      <div className="panel-actions">
        <DialogClose className="ag-btn">Cancelar</DialogClose>
        <DialogClose className="ag-btn panel-primary" onClick={() => choose(trial)}>
          Usar este visual
        </DialogClose>
      </div>
    </>
  );
}

export function LookDialog({ look, choose }: Props) {
  return (
    <Dialog>
      <DialogTrigger className="text-link">Mudar visual</DialogTrigger>
      <DialogContent className="panel-dialog ag-dialog" aria-describedby={undefined}>
        <DialogTitle>Mudar visual</DialogTitle>
        <Wardrobe look={look} choose={choose} />
      </DialogContent>
    </Dialog>
  );
}
