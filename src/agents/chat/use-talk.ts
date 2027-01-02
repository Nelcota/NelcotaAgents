import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { converse } from "../actions";
import type { Attachment } from "../attachment";
import type { Letter, Reply, Result, TalkCommand } from "../model";
import type { Preset } from "../presets";
import { enclosureOf } from "./attachments";
import { useLive } from "./live";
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
  const [routine, setRoutine] = useState<Extract<Reply, { ok: true }>["routine"]>();
  const [attempt, setAttempt] = useState(0);
  const waiting = messages?.at(-1)?.status === "running";
  const version = useRef(0);

  function receive(reply: Reply) {
    version.current += 1;
    if (!reply.ok) {
      setError(reply.error);

      return;
    }

    setMessages(reply.results);
    setRoutine((current) => reply.routine ?? current);
    setAvailable((current) => reply.available ?? current);
    setError((current) => (current === offline ? "" : current));
  }

  // The answer exists on the server but could not be read yet, so the page keeps asking for it.
  function expect(runId: string, prompt: string) {
    const started = new Date().toISOString();
    const item = { id: runId, prompt, scheduled: false, started, output: "" };
    setMessages((current = []) => [...current, { ...item, status: "running" }]);
  }

  function reload() {
    setError("");
    setAttempt((count) => count + 1);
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
  }, [id, waiting, attempt]);

  return { messages, available, routine, error, setError, receive, expect, waiting, reload };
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

  function write(message: string, files: Attachment[]) {
    const last = unanswered.current;
    const same = last?.message === message && last.files === files;
    const letter = same ? last : { message, files, messageId: crypto.randomUUID() };
    unanswered.current = letter;

    return letter;
  }

  function settle() {
    unanswered.current = undefined;
  }

  return { write, settle };
}

// The menu and the cards also tell how the last answer went.
function useNews(status: Result["status"] | undefined) {
  const router = useRouter();
  const before = useRef(status);
  useEffect(() => {
    const changed = before.current !== undefined && status !== undefined;
    if (changed && before.current !== status) {
      router.invalidate().catch(reportError);
    }

    before.current = status;
  }, [router, status]);
}

function questionOf({ message, files = [] }: Letter) {
  return { prompt: message, files: files.map(enclosureOf) };
}

// A message made only of files still needs to say something.
const wordless = "Veja o que enviei.";

function useUnsent(first: Letter[]) {
  const [unsent, setUnsent] = useState(first);

  function wait(letter: Letter) {
    setUnsent((letters) => [...letters, letter]);
  }

  function discard({ messageId }: Letter) {
    setUnsent((letters) => letters.filter((letter) => letter.messageId !== messageId));
  }

  // In a new conversation, what was written before is a new message. With the old ID, its answer
  // would stay in the past.
  function renumber() {
    setUnsent((letters) =>
      letters.map((letter) => ({ ...letter, messageId: crypto.randomUUID() })),
    );
  }

  return { unsent, wait, discard, renumber };
}

type Target = Pick<Options, "id" | "begin" | "written"> & {
  talk: ReturnType<typeof useMessages>;
  line: ReturnType<typeof useLive>;
  arrived: ReturnType<typeof arrivalOf>;
};

function useSending({ id, begin, written, talk, line, arrived }: Target) {
  const [draft, setDraft] = useState(arrived?.draft ?? written);
  const [files, setFiles] = useState(arrived?.files ?? []);
  const { unsent, wait, discard, renumber } = useUnsent(arrived?.unsent ?? []);
  const arrive = useArrival();
  const { write, settle } = useLetter();
  const latest = useRef({ draft, files, unsent });
  useEffect(() => {
    latest.current = { draft, files, unsent };
  }, [draft, files, unsent]);

  // The text goes back to the field only if nothing was written there in the meantime.
  function keep(letter: Letter, again: boolean) {
    if (!again && latest.current.draft.trim() === "" && latest.current.files.length === 0) {
      const sent = letter.files ?? [];
      setDraft(letter.message === wordless && sent.length > 0 ? "" : letter.message);
      setFiles(sent);

      return;
    }

    wait(letter);
  }

  async function deliver(text: string, kept?: Letter) {
    const letter = kept ?? write(text, files);
    const command = commandFor({ id, begin }, letter);
    if (command === undefined) {
      return;
    }

    talk.setError("");
    if (kept === undefined) {
      setDraft("");
      setFiles([]);
    }

    discard(letter);
    const reply = await line.tell(command, questionOf(letter));
    if (!reply.ok) {
      talk.setError(reply.error);
      line.settle();
      keep(letter, kept !== undefined);

      return;
    }

    settle();
    const answer = await ask({ action: "read", id: reply.id });
    if (id === undefined) {
      const results = answer.ok ? answer.results : undefined;
      const { id: born } = reply;
      await arrive(() => ({ id: born, results: results ?? [], ...latest.current }));

      return;
    }

    talk.receive(answer);
    if (!answer.ok && reply.runId !== undefined) {
      talk.expect(reply.runId, text);
    }

    line.settle();
  }

  function restart() {
    settle();
    renumber();
  }

  return { draft, setDraft, files, setFiles, unsent, discard, deliver, restart };
}

// The same question runs again in its place, instead of appearing twice.
function useRetry(
  id: string | undefined,
  talk: ReturnType<typeof useMessages>,
  line: ReturnType<typeof useLive>,
) {
  return async function again({ id: runId, prompt, files = [] }: Result) {
    if (id === undefined) {
      return;
    }

    talk.setError("");
    const reply = await line.tell({ action: "retry", id, runId }, { prompt, files });
    talk.receive(await ask({ action: "read", id }));
    line.settle();
    if (!reply.ok) {
      talk.setError(reply.error);
    }
  };
}

// Ends the answer this page follows, or the one it found already running.
function useStop(
  id: string | undefined,
  talk: ReturnType<typeof useMessages>,
  line: ReturnType<typeof useLive>,
) {
  const [stopping, setStopping] = useState(false);
  const last = talk.messages?.at(-1);
  const found = id !== undefined && talk.waiting && last !== undefined;
  const run = line.live?.run ?? (found ? { id, runId: last.id, started: last.started } : undefined);

  async function stop() {
    if (run === undefined || stopping) {
      return;
    }

    setStopping(true);
    const reply = await ask({ action: "stop", ...run });
    if (!reply.ok) {
      talk.setError(reply.error);
    }

    if (line.live === undefined) {
      talk.receive(await ask({ action: "read", id: run.id }));
    }

    setStopping(false);
  }

  return { stop, stoppable: run !== undefined && !stopping };
}

type Renewal = Pick<Options, "id"> & {
  talk: ReturnType<typeof useMessages>;
  restart: () => void;
  busy: boolean;
};

// Nothing can be sent while it starts over, or the message would use the old context.
function useRenewal({ id, talk, restart, busy }: Renewal) {
  const [renewing, setRenewing] = useState(false);

  async function renew() {
    if (id === undefined || busy || renewing) {
      return;
    }

    setRenewing(true);
    const reply = await ask({ action: "renew", id });
    talk.receive(reply);
    if (reply.ok) {
      restart();
    }

    setRenewing(false);
  }

  return { renewing, renew };
}

export function useTalk({ id, model, begin, available, written }: Options) {
  const [arrived] = useState(() => arrivalOf(id));
  const talk = useMessages({ id, available, first: arrived?.results });
  const line = useLive(failure);
  useNews(talk.messages?.at(-1)?.status);
  const message = useSending({ id, begin, written, talk, line, arrived });
  const again = useRetry(id, talk, line);
  const ending = useStop(id, talk, line);
  const busy = line.live !== undefined || talk.waiting;
  const { renewing, renew } = useRenewal({ id, talk, restart: message.restart, busy });

  function send(text = message.draft) {
    const words = text.trim() === "" && message.files.length > 0 ? wordless : text.trim();
    if (words !== "" && !busy && !renewing) {
      message.deliver(words).catch(reportError);
    }
  }

  function resend(letter: Letter) {
    if (!busy && !renewing) {
      message.deliver(letter.message, letter).catch(reportError);
    }
  }

  async function retry(run: Result) {
    if (!busy && !renewing) {
      await again(run);
    }
  }

  const open = useEffectEvent(() => {
    forgetArrival();
    const posted = collect(model);
    if (posted !== undefined) {
      send(posted);
    }
  });
  useEffect(() => {
    const timer = setTimeout(() => open());

    return () => clearTimeout(timer);
  }, []);

  return {
    ...talk,
    ...message,
    ...ending,
    live: line.live,
    busy,
    renewing,
    started: busy || talk.messages?.[0] !== undefined || message.unsent.length > 0,
    born: arrived !== undefined && talk.messages?.length === 1,
    send,
    resend,
    retry,
    renew,
  };
}

export type Talk = ReturnType<typeof useTalk>;
