import type { Result } from "../model";

export type Mood = "idle" | "listening" | "working" | "done" | "failed" | "paused" | "tired";

type Situation = {
  busy: boolean;
  draft: string;
  speaking: boolean;
  // Only while the person has not moved on: a reaction belongs to one run and never repeats.
  outcome: Result["status"] | undefined;
  refused: boolean;
  available: number | undefined;
  paused: boolean;
};

export function moodOf(situation: Situation): Mood {
  const { busy, draft, speaking, outcome, refused, available, paused } = situation;
  if (busy) {
    return "working";
  }

  if (speaking || draft.trim() !== "") {
    return "listening";
  }

  if (outcome === "done" || outcome === "failed") {
    return outcome;
  }

  if (available === 0) {
    return "tired";
  }

  if (refused) {
    return "failed";
  }

  return paused ? "paused" : "idle";
}

export const lines: Partial<Record<Mood, readonly [title: string, subtitle: string]>> = {
  listening: ["Pode falar.", "Estou ouvindo."],
  working: ["Já estou nisso.", "Um instante."],
  done: ["Prontinho!", "Veja o resultado."],
  failed: ["Ih, deu nó.", "Vamos tentar de novo?"],
  paused: ["Tirei um cochilo.", "A rotina está em pausa."],
  tired: ["Fiquei sem bateria.", "Volto à meia-noite."],
};

export type Started = { id: string; heard: boolean };

// Follow the exact record: a scheduled run can finish at the same moment.
export function followRun(started: Started | undefined, results: Result[] | undefined) {
  if (started === undefined) {
    return { outcome: undefined, reaction: undefined, waiting: false };
  }

  const outcome = results?.find((result) => result.id === started.id);
  if (outcome === undefined || outcome.status === "running") {
    return { outcome: undefined, reaction: undefined, waiting: true };
  }

  return { outcome, reaction: started.heard ? undefined : outcome.status, waiting: false };
}
