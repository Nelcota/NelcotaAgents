import { expect, test } from "bun:test";

import { presets } from "../presets";
import { chatWith, functionsOf, insertInto } from "./functions";
import { collect, post } from "./outbox";

const [first, second] = presets;

test("the recorded model wins over instructions copied from another one", () => {
  const edited = { model: second.name, instructions: first.instructions, task: "Task" };
  expect(functionsOf(edited)).toBe(second.functions);
  expect(functionsOf({ ...edited, model: null })).toBe(first.functions);
  expect(functionsOf({ ...edited, model: null, instructions: "Mine" })[0]?.text).toBe("Task");
});

test("a message for a model reaches the agent that came from it, once", () => {
  expect(chatWith(first, [{ id: "1", model: first.name }])).toMatchObject({ agente: "1" });

  post(first.name, "Hello");
  expect(collect(first.name)).toBe("Hello");
  expect(collect(first.name)).toBeUndefined();

  post(first.name, "Hello");
  expect(collect(second.name)).toBeUndefined();
  expect(collect(undefined)).toBeUndefined();
});

test("a recovered message joins what was already written", () => {
  expect(insertInto("", "Sent")).toBe("Sent");
  expect(insertInto("Typed ", "Sent")).toBe("Typed\nSent");
});
