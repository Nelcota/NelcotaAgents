import { type ReactNode, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { lines, type Mood } from "../cast/mood";
import { type Look, MAX_TASK, type Result } from "../model";
import { AgentPortrait } from "../portrait";
import { insertInto } from "./functions";
import type { Talk } from "./use-talk";

const CELEBRATION_MS = 2800;

function Asked({ children }: { children: string }) {
  return (
    <p className="talk-asked" dir="auto">
      {children}
    </p>
  );
}

// The character works in the conversation, so its scene is where the answer will appear.
function Acting({ look, mood, children }: { look: Look; mood: Mood; children?: ReactNode }) {
  return (
    <div className="talk-acting" data-mood={mood}>
      <AgentPortrait look={look} large mood={mood} />
      <p>{lines[mood]?.[0]}</p>
      {children}
    </div>
  );
}

function Celebration({ look }: { look: Look }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShown(false), CELEBRATION_MS);

    return () => clearTimeout(timer);
  }, []);

  return shown ? <Acting look={look} mood="done" /> : null;
}

function Exchange({ item, look, fresh }: { item: Result; look: Look; fresh: boolean }) {
  return (
    <>
      <Asked>{item.prompt}</Asked>
      {item.status === "done" && (
        <div className="talk-answer" data-fresh={fresh ? "" : undefined}>
          <AgentPortrait look={look} />
          <p dir="auto">{item.output}</p>
        </div>
      )}
    </>
  );
}

type ThreadProps = { talk: Talk; look: Look; children: ReactNode };

function Failure({ item, look, retry }: { item: Result; look: Look; retry: () => void }) {
  return (
    <Acting look={look} mood="failed">
      <p role="alert">{item.output}</p>
      <Button type="button" className="text-link" onClick={retry}>
        Usar a mensagem de novo
      </Button>
    </Acting>
  );
}

function Reaction({ talk, look, last }: { talk: Talk; look: Look; last: Result | undefined }) {
  if (talk.busy) {
    return <Acting look={look} mood="working" />;
  }

  if (last?.status === "failed") {
    const retry = () =>
      talk.setDraft((written) => insertInto(written, last.prompt).slice(0, MAX_TASK));

    return <Failure item={last} look={look} retry={retry} />;
  }

  return last !== undefined && last.id === talk.fresh ? (
    <Celebration key={last.id} look={look} />
  ) : null;
}

export function Thread({ talk, look, children }: ThreadProps) {
  const { messages = [], sending, fresh } = talk;
  const end = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, sending, last?.status]);

  return (
    <div className="talk-thread" role="log" aria-label="Conversa">
      {messages.map((item) => (
        <Exchange key={item.id} item={item} look={look} fresh={item.id === fresh} />
      ))}
      {children}
      {sending !== undefined && <Asked>{sending}</Asked>}
      <Reaction talk={talk} look={look} last={last} />
      <div ref={end} />
    </div>
  );
}
