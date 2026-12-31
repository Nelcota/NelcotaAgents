import { expect, test } from "bun:test";

import { starter } from "./cast/design";
import { definition } from "./model";

const agent = {
  name: "Lua",
  appearance: starter,
  instructions: "Seja gentil",
  task: "Dê uma ideia",
  days: [1],
  time: "10:30",
};

test("keeps the chosen days in order", () => {
  expect(definition.parse({ ...agent, days: [7, 1, 3] }).days).toEqual([1, 3, 7]);
  expect(definition.parse({ ...agent, days: [] }).days).toEqual([]);
});

test.each([[[0]], [[8]], [[1, 1]], [[1.5]], [["1"]], [[1, 2, 3, 4, 5, 6, 7, 1]]])(
  "rejects the days %p",
  (days) => {
    expect(definition.safeParse({ ...agent, days }).success).toBe(false);
  },
);
