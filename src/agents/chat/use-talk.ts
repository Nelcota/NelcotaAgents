import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { converse } from "../actions";
import type { Reply, Result, TalkCommand } from "../model";
import type { Preset } from "../presets";
import { announce, arrivalOf, collect, forgetArrival } from "./outbox";

const CHECK_MS = 3000;
const failure: Reply = {
  ok: false,
  error: "Falha na conexão. Atualize a página antes de tentar de novo.",
};

async function ask(command: TalkCommand) {
  try {
    return await converse({ data: command });
  } catch {
    return failure;
  }
}

type Options = {
  id: string | undefined;
  name: string;
  model: Preset["name"] | undefined;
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

  function receive(reply: Reply) {
    if (!reply.ok) {
      setError(reply.error);

      return;
    }

    setMessages(reply.results);
    setAvailable((current) => reply.available ?? current);
  }

  useEffect(() => {
    if (id === undefined) {
      return undefined;
    }

    let alive = true;
    const read = () => {
      ask({ action: "read", id })
        .then((reply) => alive && receive(reply))
        .catch(reportError);
    };

    read();
    const timer = waiting ? setInterval(read, CHECK_MS) : undefined;

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id, waiting]);

  return { messages, available, error, setError, receive, waiting };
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

  return async function arrive(id: string, results: Result[], runId: string | undefined) {
    // Waits for the new list. Without it, the page would open before knowing this agent.
    await router.invalidate({ sync: true });
    // Whoever left while waiting stays where they are. The agent is already in the menu.
    if (alive.current) {
      announce({ id, results, runId });
      await navigate({ to: "/painel", search: { aba: "agentes", agente: id }, replace: true });
    }
  };
}

function commandFor({ id, model }: Pick<Options, "id" | "model">, message: string) {
  if (id !== undefined) {
    return { action: "say", id, message } as const;
  }

  return model === undefined ? undefined : ({ action: "begin", model, message } as const);
}

type Target = Pick<Options, "id" | "model" | "written"> & {
  talk: ReturnType<typeof useMessages>;
  arrivedRun: string | undefined;
};

function useSending({ id, model, written, talk, arrivedRun }: Target) {
  const [draft, setDraft] = useState(written);
  const [sending, setSending] = useState<string>();
  const [fresh, setFresh] = useState(arrivedRun);
  const arrive = useArrival();

  async function deliver(text: string) {
    const command = commandFor({ id, model }, text);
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
      setDraft((typed) => (typed === "" ? text : typed));

      return;
    }

    const answer = await ask({ action: "read", id: reply.id });
    if (id === undefined) {
      await arrive(reply.id, answer.ok ? (answer.results ?? []) : [], reply.runId);

      return;
    }

    talk.receive(answer);
    setFresh(reply.runId);
    setSending(undefined);
  }

  return { draft, setDraft, sending, fresh, setFresh, deliver };
}

export function useTalk({ id, name, model, available, written }: Options) {
  const [arrived] = useState(() => arrivalOf(id));
  const talk = useMessages({ id, available, first: arrived?.results });
  const message = useSending({ id, model, written, talk, arrivedRun: arrived?.runId });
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
    talk.receive(await ask({ action: "renew", id }));
    message.setFresh(undefined);
    setRenewing(false);
  }

  const open = useEffectEvent(() => {
    forgetArrival();
    send(collect(name) ?? "");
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
