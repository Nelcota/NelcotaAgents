import { expect, test } from "bun:test";

import { definition } from "../model";
import { presets } from "../presets";
import { definitionOf, draftOf, errorsIn, newAgent } from "./draft";

const agent = { ...newAgent(presets[0]), days: [1, 3], time: "18:30" };

test("a model starts ready to be created and the person's own task replaces its task", () => {
  expect(definition.safeParse(newAgent(presets[0])).success).toBe(true);
  expect(newAgent(presets[0], "Planeje a semana").task).toBe("Planeje a semana");
  expect(newAgent(presets[0], "  ").task).toBe(presets[0].task);
});

test("an empty agent reports every missing field at once", () => {
  expect(Object.keys(errorsIn(draftOf(newAgent())))).toEqual(["name", "task", "instructions"]);
  expect(Object.keys(errorsIn(draftOf(newAgent()), ["task"]))).toEqual(["task"]);
});

test("a routine needs a day and a real time, but an agent on demand does not", () => {
  const broken = { ...draftOf(agent), days: [], time: "25:90" };

  expect(Object.keys(errorsIn(broken))).toEqual(["days", "time"]);
  expect(errorsIn({ ...broken, automatic: false })).toEqual({});
  expect(definitionOf({ ...broken, automatic: false })).toMatchObject({ days: [], time: "09:00" });
});

test("turning the routine off saves no days and keeps the time", () => {
  expect(definitionOf({ ...draftOf(agent), automatic: false })).toMatchObject({
    days: [],
    time: "18:30",
  });
});
