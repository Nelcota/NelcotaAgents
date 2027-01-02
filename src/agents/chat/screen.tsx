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
import { type AgentFunction, functionsOf, insertInto, pitchOf } from "./functions";
import { Thread } from "./thread";
import { FunctionsTool } from "./tools";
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
      {talk.started && (
        <Button
          type="button"
          disabled={talk.busy || talk.renewing}
          onClick={() => {
            talk.renew().catch(reportError);
          }}
        >
          <Plus /> Nova conversa
        </Button>
      )}
      <Button type="button" aria-expanded={tuning} data-tune onClick={toggle}>
        <Settings /> Personalizar
      </Button>
    </div>
  );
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
  const { draft, setDraft, started, busy, error, available, send } = talk;

  return (
    <Composer
      start
      draft={draft}
      change={setDraft}
      limit={MAX_TASK}
      speaking={speaking}
      covered={covered}
      label={`Mensagem para ${name}`}
      placeholder={started ? "Continue a conversa" : `Escreva para ${name}`}
      action="Enviar"
      disabled={draft.trim() === "" || busy || available === 0}
      tools={started ? <FunctionsTool functions={functions} choose={choose} /> : null}
      error={error}
      submit={() => send()}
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
      <div className="talk-body">
        {talk.started && (
          <Thread talk={talk} look={appearance}>
            {born && <Born name={name} open={() => setTuning(true)} />}
          </Thread>
        )}
        {!talk.started && talk.messages !== undefined && <Hello {...hello} />}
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
