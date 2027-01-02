import { type ReactNode, type SyntheticEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { Edit } from "../../icons/actions";
import { ChevronLeft } from "../../icons/navigation";
import { type Definition, definition, MAX_INSTRUCTIONS, MAX_NAME, MAX_TASK } from "../model";
import { AgentPortrait } from "../portrait";
import { useAgentAction } from "../use-action";
import { definitionOf, type Editing, type Field, useDraft } from "./draft";
import { LeaveDialog, useLeave } from "./leave";
import { LookDialog } from "./look";
import { TryOut } from "./rehearsal";
import { Routine } from "./routine";

const written = ["name", "task", "instructions"] as const;

function Character({ editing: { draft, errors, change } }: { editing: Editing }) {
  return (
    <div className="editor-character">
      <AgentPortrait look={draft.appearance} video={draft.name === "VSL"} large mood="idle" />
      <div>
        <label htmlFor="name" className="visually-hidden">
          Nome do agente
        </label>
        <Input
          id="name"
          className="editor-name"
          value={draft.name}
          maxLength={MAX_NAME}
          autoComplete="off"
          placeholder="Dê um nome"
          aria-invalid={errors.name !== undefined}
          aria-describedby="name-error"
          onChange={(event) => change({ name: event.target.value })}
        />
        <p id="name-error" className="editor-error" role="alert">
          {errors.name}
        </p>
        <LookDialog look={draft.appearance} choose={(appearance) => change({ appearance })} />
      </div>
    </div>
  );
}

type PassageProps = {
  editing: Editing;
  field: "task" | "instructions";
  label: string;
  limit: number;
  example: string;
};

// It reads as plain text, and the whole passage is the field.
function Passage({ editing, field, label, limit, example }: PassageProps) {
  const { draft, errors, change } = editing;

  return (
    <div className="editor-part">
      <label htmlFor={field}>
        {label} <Edit />
      </label>
      <Textarea
        id={field}
        className="editor-prose"
        rows={2}
        value={draft[field]}
        maxLength={limit}
        placeholder={example}
        aria-invalid={errors[field] !== undefined}
        aria-describedby={`${field}-error`}
        onChange={(event) => change({ [field]: event.target.value })}
      />
      <p id={`${field}-error`} className="editor-error" role="alert">
        {errors[field]}
      </p>
    </div>
  );
}

function focusField(form: HTMLFormElement | null, field: Field) {
  const selector = { days: ".routine-days button", time: ".time-picker input" };
  const target = form?.querySelector<HTMLElement>(
    field === "days" || field === "time" ? selector[field] : `#${field}`,
  );
  target?.focus();
}

type Props = {
  initial: Definition;
  id?: string;
  paused?: boolean;
  available: number;
};

function useSaving({ initial, id }: Props) {
  const editing = useDraft(initial);
  const { draft, dirty, check } = editing;
  const { send, pending, error } = useAgentAction();
  const leaving = useLeave(dirty);
  const form = useRef<HTMLFormElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const open = useRef(false);
  const [newId] = useState(() => (id === undefined ? crypto.randomUUID() : undefined));

  useEffect(() => {
    open.current = true;

    return () => {
      open.current = false;
    };
  }, []);

  // The locked form drops the focus. After a failure it goes back to the button to try again.
  useEffect(() => {
    if (error !== "" && !pending) {
      submit.current?.focus();
    }
  }, [error, pending]);

  function ready(checked?: readonly Field[]) {
    const wrong = check(checked);
    if (wrong !== undefined) {
      focusField(form.current, wrong);
    }

    return wrong === undefined;
  }

  function save(event: SyntheticEvent) {
    event.preventDefault();
    const result = definition.safeParse(definitionOf(draft));
    if (pending || !ready() || !result.success) {
      return;
    }

    const { name } = result.data;
    send({ action: "save", id, newId, values: result.data }, () => {
      toast(id === undefined ? `${name} foi criado.` : `${name} foi salvo.`);
      // The person may have left for another page while it was being saved.
      if (!open.current) {
        return;
      }

      leaving.release();
      const leave = id === undefined ? leaving.list : leaving.back;
      leave();
    });
  }

  return { editing, pending, error, leaving, form, submit, ready, save };
}

function SaveBar({
  children,
  error,
  dirty,
}: {
  children: ReactNode;
  error: string;
  dirty: boolean;
}) {
  return (
    <div className="editor-save">
      {error === "" ? (
        <output className="editor-help">{dirty && "Alterações não salvas"}</output>
      ) : (
        <p className="editor-error" role="alert">
          {error} O que você escreveu continua aqui.
        </p>
      )}
      {children}
    </div>
  );
}

export function EditorScreen(props: Props) {
  const { id, paused = false, available } = props;
  const { editing, pending, error, leaving, form, submit, ready, save } = useSaving(props);
  const action = id === undefined ? "Criar agente" : "Salvar";

  return (
    <form ref={form} className="agent-editor" noValidate inert={pending} onSubmit={save}>
      <Button type="button" className="editor-back" onClick={leaving.back}>
        <ChevronLeft /> Voltar
      </Button>
      <Character editing={editing} />
      <div className="editor-about">
        <Passage
          editing={editing}
          field="task"
          label="O que faz"
          limit={MAX_TASK}
          example="Organize minhas três prioridades do dia."
        />
        <Passage
          editing={editing}
          field="instructions"
          label="Como responde"
          limit={MAX_INSTRUCTIONS}
          example="Em uma lista curta, com palavras simples."
        />
        <Routine editing={editing} paused={paused} />
        <TryOut editing={editing} quota={available} ready={() => ready(written)} />
        <SaveBar error={error} dirty={editing.dirty}>
          <Button type="button" size="agent" onClick={leaving.back}>
            Cancelar
          </Button>
          <Button ref={submit} type="submit" size="agent" variant="primary">
            {pending ? "Salvando…" : action}
          </Button>
        </SaveBar>
      </div>
      <LeaveDialog blocker={leaving.blocker} />
    </form>
  );
}
