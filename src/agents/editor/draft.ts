import { useState } from "react";

import { starter } from "../cast/design";
import { type Definition, definition } from "../model";
import type { Preset } from "../presets";
import { workdays } from "../schedule";
import { wrongTime } from "./clock";
import { parseTime } from "./time";

const NEW_TIME = "09:00";

const blank = { name: "", appearance: starter, instructions: "", task: "" };

export function newAgent(preset?: Preset, task = ""): Definition {
  const { name, appearance, instructions, task: suggested } = preset ?? blank;

  return {
    name,
    appearance,
    instructions,
    task: task.trim() === "" ? suggested : task,
    days: [],
    time: NEW_TIME,
  };
}

const messages = {
  name: "Dê um nome ao agente.",
  task: "Conte o que o agente deve fazer.",
  instructions: "Conte como o agente deve responder.",
  days: "Marque pelo menos um dia.",
  time: wrongTime,
} as const;
export type Field = keyof typeof messages;
export type Errors = Partial<Record<Field, string>>;
const fields = ["name", "task", "instructions", "days", "time"] as const;

// The days and the time stay in the draft while the routine is off, in case it is turned on again.
export type Draft = Definition & { automatic: boolean };

export function draftOf(agent: Definition): Draft {
  const { name, appearance, instructions, task, days, time } = agent;

  return { name, appearance, instructions, task, days, time, automatic: days.length > 0 };
}

export function definitionOf({ automatic, ...draft }: Draft) {
  if (automatic) {
    return draft;
  }

  return { ...draft, days: [], time: parseTime(draft.time) ?? NEW_TIME };
}

export function errorsIn(draft: Draft, checked: readonly Field[] = fields): Errors {
  const result = definition.safeParse(definitionOf(draft));
  const wrong = new Set(result.error?.issues.map(({ path }) => path[0]));
  if (draft.automatic && draft.days.length === 0) {
    wrong.add("days");
  }

  return Object.fromEntries(
    checked.filter((field) => wrong.has(field)).map((field) => [field, messages[field]]),
  );
}

export function useDraft(initial: Definition) {
  const [start] = useState(() => draftOf(initial));
  const [draft, setDraft] = useState(start);
  const [errors, setErrors] = useState<Errors>({});

  function change(part: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...part }));
    setErrors((current) =>
      Object.fromEntries(Object.entries(current).filter(([field]) => !(field in part))),
    );
  }

  function automate(automatic: boolean) {
    change({
      automatic,
      time: parseTime(draft.time) ?? start.time,
      days: automatic && draft.days.length === 0 ? workdays : draft.days,
    });
  }

  function check(checked?: readonly Field[]) {
    const found = errorsIn(draft, checked);
    setErrors(found);

    return fields.find((field) => found[field] !== undefined);
  }

  return {
    draft,
    errors,
    change,
    automate,
    check,
    dirty: JSON.stringify(definitionOf(draft)) !== JSON.stringify(definitionOf(start)),
  };
}

export type Editing = ReturnType<typeof useDraft>;
