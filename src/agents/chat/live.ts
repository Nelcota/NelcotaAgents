import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { speak } from "../actions";
import type { Enclosure } from "../attachment";
import type { News, Reply, Speech } from "../model";

type Run = { id: string; runId: string; started: string };
// The question being answered now, with what has already been written.
export type Live = {
  prompt: string;
  files: Enclosure[];
  since: number;
  text: string;
  run: Run | undefined;
};

// The character that was working moves to the side of the answer.
function morph(change: () => void) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || document.hidden || !("startViewTransition" in document)) {
    change();

    return;
  }

  // A newer transition may take the place of this one. The text is on the screen either way.
  const { ready, finished } = document.startViewTransition(() => flushSync(change));
  Promise.allSettled([ready, finished]).catch(reportError);
}

async function follow(command: Speech, hear: (news: News) => void) {
  const reader = (await speak({ data: command })).getReader();
  try {
    // eslint-disable-next-line no-await-in-loop -- each part continues the one before it
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      if (part.value.kind === "finished") {
        return part.value.reply;
      }

      hear(part.value);
    }

    return undefined;
  } finally {
    reader.releaseLock();
  }
}

export function useLive(failure: Reply) {
  const [live, setLive] = useState<Live>();
  // A transition draws a moment later, and the answer may already be over by then.
  const active = useRef<Live>(undefined);

  async function tell(command: Speech, question: Pick<Live, "prompt" | "files">): Promise<Reply> {
    const current: Live = { ...question, since: Date.now(), text: "", run: undefined };
    const show = () => {
      if (active.current === current) {
        setLive({ ...current });
      }
    };

    const hear = (news: News) => {
      if (news.kind === "started") {
        current.run = { id: news.id, runId: news.runId, started: news.started };
        show();
      }

      if (news.kind === "text") {
        const first = current.text === "";
        current.text += news.text;
        const draw = first ? () => morph(show) : show;
        draw();
      }
    };

    // The server goes on writing an answer that began, and the page reads it later.
    const lost = (): Reply =>
      current.run === undefined
        ? failure
        : { ok: true, id: current.run.id, runId: current.run.runId };

    active.current = current;
    show();
    try {
      return (await follow(command, hear)) ?? lost();
    } catch {
      return lost();
    }
  }

  function settle() {
    active.current = undefined;
    setLive(undefined);
  }

  return { live, tell, settle };
}
