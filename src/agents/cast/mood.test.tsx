import { expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { flower } from "../flower/design";
import { AgentPortrait } from "../portrait";
import { starter } from "./design";
import { moodOf } from "./mood";

const calm = {
  busy: false,
  draft: "",
  speaking: false,
  outcome: undefined,
  refused: false,
  available: 5,
  paused: false,
};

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

test("only cast members act, and a saved flower keeps its still portrait", () => {
  const alive = renderToStaticMarkup(<AgentPortrait look={starter} mood="failed" />);
  expect(alive).toContain('data-mood="failed"');
  expect(alive).toContain("/cast/yarn.webp");
  expect(alive).toContain('aria-hidden="true"');

  const still = renderToStaticMarkup(<AgentPortrait look={flower} mood="failed" />);
  expect(still.match(/<canvas/g)).toHaveLength(1);
  expect(still).not.toContain("data-mood");
});
