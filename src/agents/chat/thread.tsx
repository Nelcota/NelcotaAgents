import { type ReactNode, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { Copy } from "../../icons/actions";
import type { Enclosure } from "../attachment";
import { interrupted, type Letter, type Look, type Result, stopped } from "../model";
import { AgentPortrait } from "../portrait";
import { enclosureOf, Enclosures } from "./attachments";
import { useFollow } from "./follow";
import type { Talk } from "./use-talk";

const COPIED_MS = 1800;
const steps = ["Mensagem recebida", "Pensando na resposta", "Escrevendo"];

function Asked({ children, files = [] }: { children: string; files?: readonly Enclosure[] }) {
  return (
    <div className="talk-asked">
      {files.length > 0 && <Enclosures files={files} />}
      <p dir="auto">{children}</p>
    </div>
  );
}

function CopyAnswer({ text }: { text: string }) {
  const [news, setNews] = useState("");
  useEffect(() => {
    const timer = news === "" ? undefined : setTimeout(() => setNews(""), COPIED_MS);

    return () => clearTimeout(timer);
  }, [news]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNews("Copiado");
    } catch {
      setNews("Não copiou");
    }
  }

  return (
    <Button type="button" className="talk-small" onClick={copy}>
      <Copy /> <output>{news === "" ? "Copiar" : news}</output>
    </Button>
  );
}

type AnswerProps = { look: Look; text: string; live: boolean; children: ReactNode };

function Answer({ look, text, live, children }: AnswerProps) {
  return (
    <div className="talk-answer" data-live={live ? "" : undefined}>
      <AgentPortrait look={look} />
      <div>
        <p dir="auto">{text}</p>
        {children}
      </div>
    </div>
  );
}

function useSeconds(since: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, []);

  // The start may come from the server, whose clock can be a little ahead.
  return Math.max(0, Math.floor((now - since) / 1000));
}

function stateOf(step: number, at: number) {
  if (step === at) {
    return "now";
  }

  return step < at ? "past" : "next";
}

type WorkingProps = { look: Look; since: number; sent: boolean; talk: Talk };

// The agent works in the conversation, where its answer will appear.
function Working({ look, since, sent, talk }: WorkingProps) {
  const seconds = useSeconds(since);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="talk-acting" data-mood="working">
      <AgentPortrait look={look} large mood="working" />
      <div>
        <ol>
          {steps.map((step, index) => (
            <li key={step} data-step={stateOf(index, sent ? 1 : 0)}>
              {index === 0 && !sent ? "Enviando a mensagem" : step}
            </li>
          ))}
        </ol>
        <p>
          <time aria-hidden="true">{clock}</time>
          <StopAnswer talk={talk} />
        </p>
      </div>
    </div>
  );
}

function StopAnswer({ talk }: { talk: Talk }) {
  return (
    <Button
      type="button"
      className="talk-small"
      disabled={!talk.stoppable}
      onClick={() => {
        talk.stop().catch(reportError);
      }}
    >
      Parar
    </Button>
  );
}

function Failure({ item, look, retry }: { item: Result; look: Look; retry: () => void }) {
  return (
    <div className="talk-acting" data-mood="failed">
      <AgentPortrait look={look} large mood="failed" />
      <div>
        <p role="alert">{item.output}</p>
        {item.output !== interrupted && <p>Esta tentativa não gastou mensagem.</p>}
        <Button type="button" size="agent" onClick={retry}>
          Tentar de novo
        </Button>
      </div>
    </div>
  );
}

type ExchangeProps = { item: Result; look: Look; last: boolean; talk: Talk };

function Outcome({ item, look, last, talk }: ExchangeProps) {
  const retry = () => {
    talk.retry(item).catch(reportError);
  };

  if (item.status === "running") {
    const { live } = talk;
    if (item.output !== "") {
      return (
        <Answer look={look} text={item.output} live>
          <StopAnswer talk={talk} />
        </Answer>
      );
    }

    const sent = live === undefined || live.run !== undefined;

    return <Working look={look} since={Date.parse(item.started)} sent={sent} talk={talk} />;
  }

  if (item.status === "failed" && last) {
    return <Failure item={item} look={look} retry={retry} />;
  }

  if (item.status === "failed" || item.output === stopped) {
    return (
      <p className="talk-missed">
        {item.output === stopped ? stopped : "Não foi respondida."}
        <Button type="button" className="text-link" disabled={talk.busy} onClick={retry}>
          {item.output === stopped ? "Perguntar de novo" : "Tentar de novo"}
        </Button>
      </p>
    );
  }

  return (
    <Answer look={look} text={item.output} live={last}>
      <CopyAnswer text={item.output.replace(`\n\n${stopped}`, "")} />
    </Answer>
  );
}

// What the person wrote afterwards stays in the field, so this message waits here.
function Unsent({ letter, talk }: { letter: Letter; talk: Talk }) {
  return (
    <div className="talk-unsent">
      <Asked files={(letter.files ?? []).map(enclosureOf)}>{letter.message}</Asked>
      <p>
        Não foi enviada.
        <Button
          type="button"
          className="text-link"
          disabled={talk.busy}
          onClick={() => talk.resend(letter)}
        >
          Enviar de novo
        </Button>
        <Button type="button" className="text-link" onClick={() => talk.discard(letter)}>
          Apagar
        </Button>
      </p>
    </div>
  );
}

// The question being answered takes its place at the end, even when it is asked again.
function exchangesOf({ messages = [], live }: Talk): Result[] {
  if (live === undefined) {
    return messages;
  }

  const { prompt, files, since, text, run } = live;
  const id = run?.runId ?? "sending";
  const started = new Date(since).toISOString();
  const current = { id, prompt, files, started, output: text, scheduled: false } as const;

  return [...messages.filter((item) => item.id !== id), { ...current, status: "running" }];
}

type ThreadProps = { talk: Talk; look: Look; children: ReactNode };

export function Thread({ talk, look, children }: ThreadProps) {
  const items = exchangesOf(talk);
  const last = items.at(-1);
  const grown = `${last?.status ?? ""} ${last?.output.length ?? 0}`;
  const { end, away, jump } = useFollow(items.length + talk.unsent.length, grown);

  return (
    <div className="talk-thread" role="log" aria-label="Conversa" aria-busy={talk.busy}>
      {items.map((item) => (
        <div key={item.id} className="talk-exchange">
          <Asked files={item.files ?? []}>{item.prompt}</Asked>
          <Outcome item={item} look={look} last={item === last} talk={talk} />
        </div>
      ))}
      {children}
      {talk.unsent.map((letter) => (
        <Unsent key={letter.messageId} letter={letter} talk={talk} />
      ))}
      <div ref={end} />
      {away && (
        <Button type="button" className="talk-news" onClick={jump}>
          Nova resposta ↓
        </Button>
      )}
    </div>
  );
}
