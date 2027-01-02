import {
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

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
import { Microphone } from "../icons/work";
import { join } from "../voice/model";
import { knowsVoice, VoiceNotice } from "../voice/notice";
import { Recorder } from "../voice/recorder";
import { useVoice, type Voice } from "../voice/use-voice";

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
  speaking?: (on: boolean) => void;
  // Something else is open and may be in front of this field.
  covered?: boolean;
  error?: string;
  note?: ReactNode;
  suggestions?: readonly Suggestion[] | undefined;
  // Where the page starts: opening it puts the cursor here.
  start?: boolean;
  // Takes the place of the button that adds context.
  tools?: ReactNode;
  // Opens the field, with what can be added to the message.
  lead?: ReactNode;
  // What goes with the message, above the text.
  tray?: ReactNode;
  // Pictures and documents pasted in the field.
  paste?: (files: File[]) => void;
  children?: ReactNode;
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

function Speak({ disabled, speak }: { disabled: boolean; speak: () => void }) {
  return (
    <Button
      type="button"
      disabled={disabled}
      aria-label="Falar"
      title="Falar. A IA da Nelcota transforma a sua voz em texto."
      onClick={speak}
    >
      <Microphone />
    </Button>
  );
}

type FieldProps = ComposerProps & {
  field: RefObject<HTMLTextAreaElement | null>;
  insert: (text: string) => void;
  speak: () => void;
};

// Text that was already there is a beginning, so the cursor goes to its end.
function continueText({ target }: FocusEvent<HTMLTextAreaElement>) {
  if (target.selectionEnd === 0) {
    target.setSelectionRange(target.value.length, target.value.length);
  }
}

function Lead({ lead, tools, locked = false, draft, limit, insert }: FieldProps) {
  if (lead !== undefined || tools !== undefined) {
    return lead;
  }

  return <AddContext locked={locked} draft={draft} limit={limit} insert={insert} />;
}

function pasteFiles(event: ClipboardEvent, paste: ComposerProps["paste"]) {
  const files = [...event.clipboardData.files];
  if (files.length > 0 && paste !== undefined) {
    event.preventDefault();
    paste(files);
  }
}

function sendOnEnter(event: KeyboardEvent, trigger: HTMLButtonElement | null) {
  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
    event.preventDefault();
    trigger?.click();
  }
}

function Writer(props: FieldProps) {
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
    field,
    speak,
    start = false,
    tools,
    paste,
  } = props;
  const trigger = useRef<HTMLButtonElement>(null);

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
    <>
      <Lead {...props} locked={locked} />
      <InputGroupTextarea
        ref={field}
        data-start={start ? "" : undefined}
        onFocus={start ? continueText : undefined}
        aria-label={label}
        rows={1}
        value={draft}
        placeholder={placeholder ?? "Escreva o que quiser"}
        maxLength={limit}
        readOnly={locked}
        onChange={(event) => change(event.target.value)}
        onPaste={(event) => pasteFiles(event, paste)}
        onKeyDown={(event) => sendOnEnter(event, trigger.current)}
      />
      {tools}
      <Speak disabled={locked || draft.length >= limit} speak={speak} />
      {button}
    </>
  );
}

const announcements = {
  off: "",
  opening: "Abrindo o microfone.",
  listening: "Gravando a sua fala.",
  finishing: "Finalizando a transcrição.",
} satisfies Record<Voice["phase"], string>;

function tooLong(limit: number) {
  return `O texto passou de ${limit} caracteres, e o final da sua fala ficou de fora.`;
}

// Nobody may be recorded by a microphone that left the screen.
function useVisibleRecording(
  field: RefObject<HTMLElement | null>,
  listening: boolean,
  interrupt: () => void,
) {
  const check = useEffectEvent(() => {
    const element = field.current;
    if (element !== null && getComputedStyle(element).visibility === "hidden") {
      interrupt();
    }
  });

  useEffect(() => {
    if (!listening) {
      return undefined;
    }

    const look = () => check();
    look();
    window.addEventListener("resize", look);

    return () => window.removeEventListener("resize", look);
  }, [listening]);
}

type Dictation = Pick<ComposerProps, "draft" | "limit" | "speaking" | "covered"> & {
  dock: RefObject<HTMLElement | null>;
  insert: (text: string) => void;
  focusField: () => void;
};

function useDictation(options: Dictation) {
  const { draft, limit, speaking, covered = false, dock, insert, focusField } = options;
  const [asking, setAsking] = useState(false);

  function write(spoken: string) {
    const text = join(draft, spoken);
    insert(text);

    return text.length > limit ? tooLong(limit) : "";
  }

  const voice = useVoice({ write, active: speaking });
  const recording = voice.phase !== "off";

  function cancel() {
    voice.cancel();
    requestAnimationFrame(focusField);
  }

  // What was already understood stays in the field, and nothing else is transcribed.
  function interrupt() {
    const spoken = join(voice.words.said, voice.words.draft);
    voice.cancel();
    if (spoken !== "") {
      voice.warn(write(spoken));
    }
  }

  useVisibleRecording(dock, recording && covered, interrupt);

  function speak() {
    if (knowsVoice()) {
      voice.start();

      return;
    }

    setAsking(true);
  }

  function accept() {
    setAsking(false);
    voice.start();
  }

  function refuse() {
    setAsking(false);
    requestAnimationFrame(focusField);
  }

  return { voice, recording, asking, cancel, speak, accept, refuse };
}

export function Composer(props: ComposerProps) {
  const { draft, change, limit, locked = false, error, submit, children } = props;
  const dock = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  function insert(text: string) {
    change(text.slice(0, limit));
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(text.length, text.length);
    });
  }

  const focusField = () => field.current?.focus();
  const dictation = useDictation({ ...props, dock, insert, focusField });
  const { voice, recording, cancel } = dictation;

  // A notice about the microphone gives way to what the person does next.
  function moveOn(action: () => void) {
    voice.warn("");
    action();
  }

  return (
    <div ref={dock} className="stage-dock">
      {dictation.asking && <VoiceNotice accept={dictation.accept} refuse={dictation.refuse} />}
      <Suggestions
        {...props}
        locked={locked || recording}
        error={voice.error !== "" ? voice.error : (error ?? "")}
        insert={insert}
      />
      <output className="visually-hidden">{announcements[voice.phase]}</output>
      <InputGroup
        className="chat-input"
        onKeyDown={(event) => {
          if (recording && event.key === "Escape") {
            cancel();
          }
        }}
      >
        {props.tray}
        {recording ? (
          <Recorder voice={{ ...voice, cancel }} draft={draft} />
        ) : (
          <Writer
            {...props}
            change={(text) => moveOn(() => change(text))}
            submit={() => moveOn(() => submit?.())}
            field={field}
            insert={insert}
            speak={dictation.speak}
          />
        )}
      </InputGroup>
      {children}
    </div>
  );
}
