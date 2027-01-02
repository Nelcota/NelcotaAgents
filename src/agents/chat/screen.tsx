import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";

import { ArrowRight, Plus, Settings } from "../../icons/navigation";
import { Composer } from "../../panel/stage";
import { moodOf } from "../cast/mood";
import { type Look, MAX_TASK, type Profile } from "../model";
import { AgentPortrait } from "../portrait";
import type { Preset } from "../presets";
import { AddTool, Tray, useAttaching } from "./attachments";
import { type AgentFunction, functionsOf, insertInto, pitchOf } from "./functions";
import { describeRoutine } from "./routine";
import { Thread } from "./thread";
import { Tune } from "./tune";
import { type Talk, useTalk } from "./use-talk";

type Who = { agent: Profile; preset?: never } | { agent?: never; preset: Preset };

function quotaMessage(available: number) {
  if (available === 0) {
    return "As mensagens de hoje acabaram. Voltam à meia-noite, no horário de Brasília.";
  }

  return available === 1 ? "Resta 1 mensagem hoje" : `Restam ${available} mensagens hoje`;
}

type HelloProps = {
  name: string;
  look: Look;
  pitch: string;
  talk: Talk;
  speaking: boolean;
  functions: readonly AgentFunction[];
  choose: (text: string) => void;
};

function Hello({ name, look, pitch, talk, speaking, functions, choose }: HelloProps) {
  const { draft, available, error } = talk;
  const refused = error !== "";
  const mood = moodOf({
    busy: false,
    draft,
    speaking,
    outcome: undefined,
    refused,
    available,
    paused: false,
  });

  return (
    <div className="talk-hello">
      <AgentPortrait look={look} large mood={mood} />
      <h2>Oi, eu sou {name}.</h2>
      <p>{pitch}</p>
      <ul aria-label="Funções">
        {functions.map(({ label, text }) => (
          <li key={label}>
            <Button type="button" onClick={() => choose(text)}>
              {label} <ArrowRight />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Born({ name, open }: { name: string; open: () => void }) {
  return (
    <p className="talk-born">
      {name} agora está em Meus agentes.
      <Button type="button" className="text-link" onClick={open}>
        Personalizar
      </Button>
    </p>
  );
}

type BarProps = { talk: Talk; tuning: boolean; toggle: () => void };

function TalkBar({ talk, tuning, toggle }: BarProps) {
  return (
    <div className="talk-bar">
      {talk.routine !== undefined && (
        <Button type="button" className="talk-routine-news" onClick={toggle}>
          {describeRoutine(talk.routine)}
        </Button>
      )}
      {talk.started && (
        <Button
          type="button"
          disabled={talk.busy || talk.renewing}
          aria-label="Nova conversa"
          title="Nova conversa"
          onClick={() => {
            talk.renew().catch(reportError);
          }}
        >
          <Plus /> <span>Nova conversa</span>
        </Button>
      )}
      <Button
        type="button"
        aria-label="Personalizar"
        title="Personalizar"
        aria-expanded={tuning}
        data-tune
        onClick={toggle}
      >
        <Settings /> <span>Personalizar</span>
      </Button>
    </div>
  );
}

type ContentProps = HelloProps & { born: boolean; open: () => void };

function Content({ born, open, ...hello }: ContentProps) {
  const { talk, look, name } = hello;
  if (talk.started) {
    return (
      <Thread talk={talk} look={look}>
        {born && <Born name={name} open={open} />}
      </Thread>
    );
  }

  return talk.messages === undefined ? <Opening talk={talk} look={look} /> : <Hello {...hello} />;
}

function Opening({ talk, look }: { talk: Talk; look: Look }) {
  const failed = talk.error !== "";

  return (
    <div className="talk-hello">
      <AgentPortrait look={look} large mood={failed ? "failed" : "idle"} />
      {failed ? (
        <>
          <p role="alert">Não deu para abrir a conversa.</p>
          <p>Confira a internet. Suas mensagens continuam guardadas.</p>
          <Button type="button" size="agent" onClick={talk.reload}>
            Tentar de novo
          </Button>
        </>
      ) : (
        <p>Abrindo a conversa…</p>
      )}
    </div>
  );
}

// The answer arrives in many parts, and reading each one aloud would only confuse.
function announcementOf({ busy, renewing, messages }: Talk) {
  if (renewing) {
    return "Começando uma conversa nova.";
  }

  if (busy) {
    return "Pensando na resposta.";
  }

  return messages?.at(-1)?.status === "done" ? "Resposta pronta." : "";
}

type FieldProps = {
  name: string;
  talk: Talk;
  functions: readonly AgentFunction[];
  choose: (text: string) => void;
  speaking: (on: boolean) => void;
  covered: boolean;
};

function TalkField({ name, talk, functions, choose, speaking, covered }: FieldProps) {
  const { draft, setDraft, files, setFiles, started, busy, error, available, send } = talk;
  const attaching = useAttaching({ files, change: setFiles });
  const empty = draft.trim() === "" && files.length === 0;
  const waiting = busy || talk.renewing || attaching.reading;
  const unopened = talk.messages === undefined;

  return (
    <Composer
      start
      draft={draft}
      change={setDraft}
      limit={MAX_TASK}
      lead={<AddTool attaching={attaching} functions={functions} choose={choose} />}
      tray={<Tray files={files} attaching={attaching} />}
      paste={(pasted) => {
        attaching.add(pasted).catch(reportError);
      }}
      speaking={speaking}
      covered={covered}
      label={`Mensagem para ${name}`}
      placeholder={started ? "Continue a conversa" : `Escreva para ${name}`}
      action="Enviar"
      disabled={empty || waiting || unopened || available === 0}
      error={unopened ? "" : [error, attaching.note].filter((text) => text !== "").join(" ")}
      submit={() => {
        attaching.clear();
        send();
      }}
    >
      <p className="talk-quota">{quotaMessage(available)}</p>
    </Composer>
  );
}

function useChat({ agent, preset, available }: ChatProps) {
  const { draftTask = "" } = useRouterState({ select: ({ location }) => location.state });

  return useTalk({
    id: agent?.id,
    model: agent?.model ?? preset?.name,
    begin: preset?.name,
    available,
    written: draftTask,
  });
}

type ChatProps = Who & { available: number };

export function Chat(props: ChatProps) {
  const { agent } = props;
  const { name, appearance, ...who } = agent ?? props.preset;
  const talk = useChat(props);
  const [speaking, setSpeaking] = useState(false);
  const [tuning, setTuning] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const functions = functionsOf(who);
  const { born } = talk;

  // The page changed address under the person, who was in the middle of a conversation.
  useEffect(() => {
    if (born) {
      stage.current?.querySelector("textarea")?.focus({ preventScroll: true });
    }
  }, [born]);

  function choose(text: string) {
    talk.setDraft((written) => insertInto(written, text).slice(0, MAX_TASK));
    requestAnimationFrame(() => stage.current?.querySelector("textarea")?.focus());
  }

  function closeTune() {
    // On a narrow screen the button only takes the focus after the panel is gone.
    flushSync(() => setTuning(false));
    stage.current?.querySelector<HTMLElement>("[data-tune]")?.focus();
  }

  const hello = { name, look: appearance, pitch: pitchOf(who), talk, speaking, functions, choose };

  return (
    <div ref={stage} className="talk" data-tuning={tuning ? "" : undefined}>
      {agent !== undefined && (
        <TalkBar talk={talk} tuning={tuning} toggle={() => setTuning(!tuning)} />
      )}
      <output className="visually-hidden">{announcementOf(talk)}</output>
      <div className="talk-body">
        <Content {...hello} born={born} open={() => setTuning(true)} />
      </div>
      <TalkField
        name={name}
        talk={talk}
        functions={functions}
        choose={choose}
        speaking={setSpeaking}
        covered={tuning}
      />
      {tuning && agent !== undefined && <Tune agent={agent} close={closeTune} />}
    </div>
  );
}
