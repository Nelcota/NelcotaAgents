import { type ReactElement, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { ArrowRight, ChevronLeft, X } from "../icons/navigation";
import { castFrom, isCast, randomCast } from "./cast/design";
import { CastOptions } from "./cast/options";
import { DownloadMascot, Mascot } from "./flower/toy";
import { type Definition, definition, type Look, rhythmNames, rhythms } from "./model";
import { useAgentAction } from "./use-action";

function Fields({ initial }: { initial: Definition }) {
  return (
    <FieldGroup className="ag-fields">
      <FieldLabel>
        Nome
        <Input
          name="name"
          required
          maxLength={42}
          defaultValue={initial.name}
          placeholder="Ex. Aurora"
        />
      </FieldLabel>
      <FieldLabel>
        Personalidade e instruções
        <Textarea
          name="instructions"
          required
          maxLength={1800}
          defaultValue={initial.instructions}
          rows={3}
          placeholder="Como deve pensar e responder?"
        />
      </FieldLabel>
      <FieldLabel>
        Tarefa padrão
        <Textarea
          name="task"
          required
          maxLength={2400}
          defaultValue={initial.task}
          rows={3}
          placeholder="O que deve entregar a cada execução?"
        />
      </FieldLabel>
      <Timing initial={initial} />
    </FieldGroup>
  );
}

function Timing({ initial }: { initial: Definition }) {
  const [rhythm, setRhythm] = useState<string>(initial.rhythm);

  return (
    <div className="ag-timing">
      <FieldLabel>
        Frequência
        <NativeSelect
          name="rhythm"
          value={rhythm}
          onChange={(event) => setRhythm(event.target.value)}
        >
          {rhythms.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {rhythmNames[value]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </FieldLabel>
      {rhythm !== "manual" && (
        <FieldLabel>
          Hora de Brasília
          <Input name="time" type="time" required defaultValue={initial.time} />
        </FieldLabel>
      )}
    </div>
  );
}

type Props = { initial: Definition; id?: string; children: ReactElement };

type StageProps = {
  initial: Definition;
  look: Look;
  change: (next: Look) => void;
  settings: boolean;
};

function Studio({ initial, look, change, settings }: StageProps) {
  return (
    <div className="ag-form-grid">
      <div className="ag-appearance">
        <CardContent className="agent-art">
          <Mascot look={look} />
        </CardContent>
        <div className="toy-tools">
          {!settings && (
            <>
              <Button type="button" onClick={() => change(randomCast())}>
                Sortear
              </Button>
              <Button type="button" onClick={() => change(initial.appearance)}>
                Restaurar
              </Button>
            </>
          )}
          <DownloadMascot look={look} />
        </div>
      </div>
      <div hidden={settings}>
        {!isCast(look) && (
          <p className="toy-notice">
            Esta flor é de uma versão anterior. Ao mudar qualquer opção, ela vira a nova Flora, sem
            os acessórios que deixaram de existir. Use Restaurar para voltar.
          </p>
        )}
        <CastOptions look={isCast(look) ? look : castFrom(look)} change={change} />
      </div>
      <div hidden={!settings}>
        <Fields initial={initial} />
      </div>
    </div>
  );
}

function Controls({
  settings,
  pending,
  switchStage,
  id,
}: {
  settings: boolean;
  pending: boolean;
  switchStage: (value: boolean) => void;
  id: string | undefined;
}) {
  return settings ? (
    <footer className="agent-head">
      <Button size="agent" type="button" disabled={pending} onClick={() => switchStage(false)}>
        <ChevronLeft />
        Visual
      </Button>
      <p>
        Ao executar, a DeepSeek recebe o nome, as instruções e a tarefa. Cada execução usa a cota
        diária.
      </p>
      <Button size="agent" variant="primary" disabled={pending} type="submit">
        {id === undefined ? "Criar agente" : "Salvar alterações"}
      </Button>
    </footer>
  ) : (
    <footer className="agent-head">
      <p>Baixe seu mascote em PNG com fundo transparente ou continue para configurar o agente.</p>
      <Button size="agent" variant="primary" type="button" onClick={() => switchStage(true)}>
        Configurar agente <ArrowRight />
      </Button>
    </footer>
  );
}

function AgentForm({
  initial,
  id,
  close,
}: {
  initial: Definition;
  id: string | undefined;
  close: () => void;
}) {
  const [look, setLook] = useState(initial.appearance);
  const [settings, setSettings] = useState(false);
  const { error, pending, send, setError } = useAgentAction();
  const form = useRef<HTMLFormElement>(null);

  function switchStage(next: boolean) {
    setSettings(next);
    requestAnimationFrame(() => {
      const element = form.current;
      element?.parentElement?.scrollTo(0, 0);
      element
        ?.querySelector<HTMLElement>(
          next ? "input[name=name]" : 'button[role="tab"][aria-selected="true"]',
        )
        ?.focus({ preventScroll: true });
    });
  }

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        if (!settings) {
          return;
        }

        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const result = definition.safeParse({ time: initial.time, ...fields, appearance: look });
        if (!result.success) {
          setError("Confira o nome, as instruções, a tarefa e o horário.");

          return;
        }

        send({ action: "save", id, values: result.data }, close);
      }}
    >
      <Studio initial={initial} look={look} change={setLook} settings={settings} />
      {error !== "" && (
        <p className="ag-error" role="alert">
          {error}
        </p>
      )}
      <Controls id={id} settings={settings} switchStage={switchStage} pending={pending} />
    </form>
  );
}

export function Editor({ initial, id, children }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="panel-dialog ag-dialog">
        <div className="agent-head">
          <div>
            <DialogTitle>{id === undefined ? "Criar mascote" : "Editar agente"}</DialogTitle>
            <DialogDescription>Escolha o mascote, as cores e o que ele carrega.</DialogDescription>
          </div>
          <DialogClose className="icon-action" aria-label="Fechar">
            <X />
          </DialogClose>
        </div>
        <AgentForm initial={initial} id={id} close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
