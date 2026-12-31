import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { converse } from "../actions";
import { MAX_TASK, type Reply, type Result, type TalkCommand } from "../model";
import type { Preset } from "../presets";
import { insertInto } from "./functions";
import { announce, arrivalOf, collect, forgetArrival } from "./outbox";

const CHECK_MS = 3000;
const offline = "Falha na conexão. Tente de novo.";
const failure: Reply = { ok: false, error: offline };

async function ask(command: TalkCommand) {
  try {
    return await converse({ data: command });
  } catch {
    return failure;
  }
}

type Options = {
  id: string | undefined;
  // The model of a new conversation, or the one this agent came from.
  model: string | undefined;
  begin: Preset["name"] | undefined;
  available: number;
  written: string;
};
type Known = Pick<Options, "id" | "available"> & { first: Result[] | undefined };

// What the server knows about the conversation, read again while an answer is on its way.
function useMessages({ id, available: allowance, first }: Known) {
  const [messages, setMessages] = useState(id === undefined ? [] : first);
  const [available, setAvailable] = useState(allowance);
  const [error, setError] = useState("");
  const waiting = messages?.at(-1)?.status === "running";
  const version = useRef(0);

  function receive(reply: Reply) {
    version.current += 1;
    if (!reply.ok) {
      setError(reply.error);

      return;
    }

    setMessages(reply.results);
    setAvailable((current) => reply.available ?? current);
    setError((current) => (current === offline ? "" : current));
  }

  // The answer exists on the server but could not be read yet, so the page keeps asking for it.
  function expect(runId: string, prompt: string) {
    const started = new Date().toISOString();
    const item = { id: runId, prompt, scheduled: false, started, output: "" };
    setMessages((current = []) => [...current, { ...item, status: "running" }]);
  }

  useEffect(() => {
    if (id === undefined) {
      return undefined;
    }

    let alive = true;
    const read = () => {
      const asked = version.current;
      // Something newer may arrive first, such as an empty conversation.
      ask({ action: "read", id })
        .then((reply) => alive && asked === version.current && receive(reply))
        .catch(reportError);
    };

    read();
    const timer = waiting ? setInterval(read, CHECK_MS) : undefined;

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id, waiting]);

  return { messages, available, error, setError, receive, expect, waiting };
}

// A model becomes an agent on its first message, so the page moves to the new address.
function useArrival() {
  const router = useRouter();
  const navigate = useNavigate();
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
    };
  }, []);

  return async function arrive(news: () => Parameters<typeof announce>[0]) {
    // Waits for the new list. Without it, the page would open before knowing this agent.
    await router.invalidate({ sync: true });
    // Whoever left while waiting stays where they are. The agent is already in the menu.
    if (alive.current) {
      const arrival = news();
      announce(arrival);
      const search = { aba: "agentes", agente: arrival.id } as const;
      await navigate({ to: "/painel", search, replace: true });
    }
  };
}

type Letter = Pick<Extract<TalkCommand, { action: "say" }>, "message" | "messageId">;

function commandFor({ id, begin }: Pick<Options, "id" | "begin">, letter: Letter) {
  if (id !== undefined) {
    return { action: "say", id, ...letter } as const;
  }

  return begin === undefined ? undefined : ({ action: "begin", model: begin, ...letter } as const);
}

// Without an answer, nobody knows if the message arrived. Sending the same text again
// keeps its ID, so the server returns the run it already has instead of charging another.
function useLetter() {
  const unanswered = useRef<Letter>(undefined);

  function write(message: string) {
    const again = unanswered.current?.message === message ? unanswered.current : undefined;
    const letter = again ?? { message, messageId: crypto.randomUUID() };
    unanswered.current = letter;

    return letter;
  }

  function settle() {
    unanswered.current = undefined;
  }

  return { write, settle };
}

type Target = Pick<Options, "id" | "begin" | "written"> & {
  talk: ReturnType<typeof useMessages>;
  arrivedRun: string | undefined;
};

function useSending({ id, begin, written, talk, arrivedRun }: Target) {
  const [draft, setDraft] = useState(written);
  const [sending, setSending] = useState<string>();
  const [fresh, setFresh] = useState(arrivedRun);
  const arrive = useArrival();
  const { write, settle } = useLetter();
  const latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
  }, [draft]);

  async function deliver(text: string) {
    const command = commandFor({ id, begin }, write(text));
    if (command === undefined) {
      return;
    }

    talk.setError("");
    setDraft("");
    setSending(text);
    const reply = await ask(command);
    if (!reply.ok) {
      talk.setError(reply.error);
      setSending(undefined);
      setDraft((typed) => (typed === "" ? text : insertInto(text, typed).slice(0, MAX_TASK)));

      return;
    }

    settle();
    const answer = await ask({ action: "read", id: reply.id });
    if (id === undefined) {
      const results = answer.ok ? (answer.results ?? []) : [];
      const { id: born, runId } = reply;
      await arrive(() => ({ id: born, results, runId, draft: latest.current }));

      return;
    }

    talk.receive(answer);
    if (!answer.ok && reply.runId !== undefined) {
      talk.expect(reply.runId, text);
    }

    setFresh(reply.runId);
    setSending(undefined);
  }

  return { draft, setDraft, sending, fresh, setFresh, deliver, settle };
}

export function useTalk({ id, model, begin, available, written }: Options) {
  const [arrived] = useState(() => arrivalOf(id));
  const talk = useMessages({ id, available, first: arrived?.results });
  const message = useSending({
    id,
    begin,
    written: arrived?.draft ?? written,
    talk,
    arrivedRun: arrived?.runId,
  });
  const [renewing, setRenewing] = useState(false);
  const busy = message.sending !== undefined || talk.waiting;
  const count = talk.messages?.length ?? 0;

  function send(text = message.draft) {
    if (text.trim() !== "" && !busy && !renewing) {
      message.deliver(text.trim()).catch(reportError);
    }
  }

  // Nothing can be sent while it starts over, or the message would use the old context.
  async function renew() {
    if (id === undefined || busy || renewing) {
      return;
    }

    setRenewing(true);
    const reply = await ask({ action: "renew", id });
    talk.receive(reply);
    message.setFresh(undefined);
    // The same text is a new message here. With the old ID, its answer would stay in the past.
    if (reply.ok) {
      message.settle();
    }

    setRenewing(false);
  }

  const open = useEffectEvent(() => {
    forgetArrival();
    send(collect(model) ?? "");
  });
  useEffect(() => {
    const timer = setTimeout(() => open());

    return () => clearTimeout(timer);
  }, []);

  return {
    ...talk,
    ...message,
    busy,
    renewing,
    started: busy || count > 0,
    born: arrived !== undefined && count === 1,
    send,
    renew,
  };
}

export type Talk = ReturnType<typeof useTalk>;
