import { type ReactElement, type ReactNode, useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group";

import type { Mood } from "../agents/cast/mood";
import type { Look } from "../agents/model";
import { AgentPortrait } from "../agents/portrait";
import { ArrowUp, Plus } from "../icons/navigation";

export function Introduction({
  look,
  video = false,
  mood = "idle",
  title,
  subtitle,
  children,
}: {
  look: Look;
  video?: boolean;
  mood?: Mood;
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="stage-intro">
      <AgentPortrait look={look} large video={video} mood={mood} />
      <h2>
        {title} <span>{subtitle}</span>
      </h2>
      {children !== undefined && <p>{children}</p>}
    </div>
  );
}

type Suggestion = { icon: ReactNode; label: string; description: string; text: string };
type ComposerProps = {
  draft: string;
  change: (value: string) => void;
  label: string;
  action: string;
  limit: number;
  placeholder?: string;
  locked?: boolean;
  disabled?: boolean;
  submit?: () => void;
  wrap?: (button: ReactElement) => ReactElement;
  error?: string;
  note?: ReactNode;
  suggestions?: readonly Suggestion[] | undefined;
};

const additions = ["Objetivo", "Público", "Contexto", "Formato da resposta"];

function AddContext({
  locked,
  draft,
  limit,
  insert,
}: {
  locked: boolean;
  draft: string;
  limit: number;
  insert: (text: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={locked}
        aria-label="Adicionar contexto"
        title="Adicionar contexto"
      >
        <Plus />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="panel-dialog stage-menu" side="top" sideOffset={12}>
        {additions.map((part) => (
          <DropdownMenuItem
            key={part}
            disabled={draft.length + part.length + 3 > limit}
            onSelect={() => insert(`${draft}${draft !== "" ? "\n" : ""}${part}: `)}
          >
            {part}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Suggestions({
  note,
  suggestions,
  locked,
  error,
  insert,
}: ComposerProps & { insert: (text: string) => void }) {
  return (
    <>
      {note != null && <div className="stage-note">{note}</div>}
      {suggestions !== undefined && (
        <div className="stage-suggestions">
          {suggestions.map(({ icon, label: caption, description, text }) => (
            <Button key={caption} type="button" disabled={locked} onClick={() => insert(text)}>
              {icon}
              <strong>{caption}</strong>
              <span>{description}</span>
            </Button>
          ))}
        </div>
      )}
      {error !== undefined && error !== "" && (
        <p className="ag-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function Composer(props: ComposerProps) {
  const {
    draft,
    change,
    label,
    action,
    limit,
    placeholder,
    locked = false,
    disabled = false,
    submit,
    wrap,
  } = props;
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function insert(text: string) {
    change(text.slice(0, limit));
    requestAnimationFrame(() => field.current?.focus());
  }

  const button = (
    <Button
      ref={trigger}
      type="button"
      disabled={disabled || locked}
      title={action}
      aria-label={action}
      className="stage-send"
      onClick={submit}
    >
      <ArrowUp />
    </Button>
  );

  return (
    <div className="stage-dock">
      <Suggestions {...props} insert={insert} />
      <InputGroup className="chat-input">
        <AddContext locked={locked} draft={draft} limit={limit} insert={insert} />
        <InputGroupTextarea
          ref={field}
          aria-label={label}
          rows={1}
          value={draft}
          placeholder={placeholder ?? "Escreva o que quiser"}
          maxLength={limit}
          readOnly={locked}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              trigger.current?.click();
            }
          }}
        />
        {wrap !== undefined ? wrap(button) : button}
      </InputGroup>
    </div>
  );
}
