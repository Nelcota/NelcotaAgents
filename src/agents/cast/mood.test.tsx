import { expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { flower } from "../flower/design";
import type { Result } from "../model";
import { AgentPortrait } from "../portrait";
import { starter } from "./design";
import { followRun, moodOf } from "./mood";

const calm = {
  busy: false,
  draft: "",
  speaking: false,
  outcome: undefined,
  refused: false,
  available: 5,
  paused: false,
};

function createResult(fields: Partial<Result>): Result {
  return {
    id: "run-1",
    prompt: "Plan",
    scheduled: false,
    started: "2026-12-30T12:00:00.000Z",
    status: "done",
    output: "Ready",
    ...fields,
  };
}

test.each([
  ["idle", {}],
  ["listening", { draft: "Plan my day" }],
  ["listening", { speaking: true, outcome: "done" }],
  ["idle", { draft: "   " }],
  ["working", { busy: true, draft: "Plan my day" }],
  ["done", { outcome: "done" }],
  ["failed", { outcome: "failed" }],
  ["done", { outcome: "done", available: 0 }],
  ["failed", { refused: true }],
  ["tired", { available: 0 }],
  ["tired", { available: 0, refused: true }],
  ["idle", { available: undefined }],
  ["paused", { paused: true }],
] as const)("shows %s for %o", (mood, situation) => {
  expect(moodOf({ ...calm, ...situation })).toBe(mood);
});

test("another run finishing at the same time never becomes the answer", () => {
  const mine = { id: "mine", heard: false };
  const scheduled = createResult({ id: "scheduled", scheduled: true });

  expect(followRun(undefined, [scheduled]).waiting).toBe(false);
  expect(followRun(mine, undefined).waiting).toBe(true);
  expect(followRun(mine, [scheduled])).toMatchObject({ outcome: undefined, waiting: true });

  const answer = createResult({ id: "mine", status: "failed" });
  expect(followRun(mine, [scheduled, answer])).toEqual({
    outcome: answer,
    reaction: "failed",
    waiting: false,
  });
});

test("each run reacts once, even with the same outcome or an erased draft", () => {
  const results = [createResult({ id: "second" }), createResult({ id: "first" })];

  expect(followRun({ id: "first", heard: false }, results).reaction).toBe("done");

  const heard = followRun({ id: "first", heard: true }, results);
  expect(heard.reaction).toBeUndefined();
  expect(heard.outcome?.id).toBe("first");

  expect(followRun({ id: "second", heard: false }, results).reaction).toBe("done");
});

test("a run in progress keeps the mascot working", () => {
  const running = createResult({ status: "running" });
  expect(followRun({ id: running.id, heard: false }, [running])).toEqual({
    outcome: undefined,
    reaction: undefined,
    waiting: true,
  });
});

test("only cast members act, and a saved flower keeps its still portrait", () => {
  const alive = renderToStaticMarkup(<AgentPortrait look={starter} mood="failed" />);
  expect(alive).toContain('data-mood="failed"');
  expect(alive).toContain("/cast/yarn.webp");
  expect(alive).toContain('aria-hidden="true"');

  const still = renderToStaticMarkup(<AgentPortrait look={flower} mood="failed" />);
  expect(still.match(/<canvas/g)).toHaveLength(1);
  expect(still).not.toContain("data-mood");
});
