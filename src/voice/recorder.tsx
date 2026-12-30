import { type RefObject, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { X } from "../icons/navigation";
import { Check } from "../icons/status";
import { clock, join } from "./model";
import type { Voice } from "./use-voice";

const BARS = 14;
const STEP_MS = 70;
const QUIET_BAR = 0.16;
const GAIN = 7;

function Meter({ level, running }: { level: RefObject<number>; running: boolean }) {
  const bars = useRef<HTMLSpanElement>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) {
      return undefined;
    }

    const started = performance.now();
    const heights = Array.from({ length: BARS }, () => 0);
    const timer = setInterval(() => {
      heights.shift();
      heights.push(level.current * GAIN);
      for (const [index, bar] of [...(bars.current?.children ?? [])].entries()) {
        const height = Math.min(1, Math.max(QUIET_BAR, heights[index] ?? 0));
        bar.setAttribute("style", `transform: scaleY(${height})`);
      }

      setSeconds(Math.floor((performance.now() - started) / 1000));
    }, STEP_MS);

    return () => clearInterval(timer);
  }, [level, running]);

  return (
    <span className="voice-meter" aria-hidden="true">
      <span ref={bars}>
        {Array.from({ length: BARS }, (_, index) => (
          <i key={index} />
        ))}
      </span>
      <time>{clock(seconds)}</time>
    </span>
  );
}

function hintOf(phase: Voice["phase"]) {
  switch (phase) {
    case "opening":
      return "Abrindo o microfone…";
    case "finishing":
      return "Finalizando…";
    default:
      return "Pode falar…";
  }
}

export function Recorder({ voice, draft }: { voice: Voice; draft: string }) {
  const { phase, words, level, stop, cancel } = voice;
  const done = useRef<HTMLButtonElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const said = join(draft, words.said);
  const listening = phase === "listening";

  useEffect(() => {
    if (listening) {
      done.current?.focus({ preventScroll: true });
    }
  }, [listening]);

  useEffect(() => {
    text.current?.scrollTo(0, text.current.scrollHeight);
    // The field grows with the speech, and on a phone its end could leave the screen.
    done.current?.scrollIntoView({ block: "nearest" });
  }, [words]);

  return (
    <>
      <Button type="button" aria-label="Cancelar gravação" title="Cancelar" onClick={cancel}>
        <X />
      </Button>
      <div ref={text} className="voice-text">
        {said} <em>{words.draft}</em>
        {said === "" && words.draft === "" && <em>{hintOf(phase)}</em>}
      </div>
      <Meter level={level} running={listening} />
      <Button
        ref={done}
        type="button"
        className="voice-finish"
        aria-label="Concluir gravação"
        title="Concluir"
        disabled={!listening}
        onClick={stop}
      >
        <Check />
      </Button>
    </>
  );
}
