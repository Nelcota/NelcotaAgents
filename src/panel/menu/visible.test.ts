import { expect, test } from "bun:test";

import { visibleAgents } from "./visible";

const agents = ["a", "b", "c", "d", "e", "f", "g", "h"];

test("the first five keep their places and the rest are counted", () => {
  expect(visibleAgents(agents, undefined, false)).toEqual({
    shown: ["a", "b", "c", "d", "e"],
    hidden: 3,
  });
  expect(visibleAgents(["a"], undefined, false)).toEqual({ shown: ["a"], hidden: 0 });
  expect(visibleAgents([], undefined, false)).toEqual({ shown: [], hidden: 0 });
});

test("opening an agent outside the first five adds it without removing another", () => {
  expect(visibleAgents(agents, "g", false)).toEqual({
    shown: ["a", "b", "c", "d", "e", "g"],
    hidden: 2,
  });
  expect(visibleAgents(agents, "b", false).shown).toHaveLength(5);
});

test("everything appears on request", () => {
  expect(visibleAgents(agents, "g", true)).toEqual({ shown: agents, hidden: 0 });
});
