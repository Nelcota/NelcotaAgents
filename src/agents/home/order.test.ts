import { expect, test } from "bun:test";

import { starter } from "../cast/design";
import type { Profile } from "../model";
import { arrange, routineOf } from "./order";

function createAgent(fields: Partial<Profile>): Profile {
  return {
    id: String(fields.name),
    name: "Lua",
    appearance: starter,
    instructions: "Seja gentil",
    task: "Dê uma ideia",
    days: [],
    time: "09:00",
    paused: false,
    nextAt: null,
    failed: false,
    model: null,
    ...fields,
  };
}

const agents = [
  createAgent({ name: "Pausado", days: [1], paused: true }),
  createAgent({ name: "Pedido", task: "Organize as reuniões" }),
  createAgent({ name: "Depois", days: [2], nextAt: "2027-01-05T12:00:00.000Z" }),
  createAgent({ name: "Antes", days: [1], nextAt: "2027-01-04T12:00:00.000Z" }),
  createAgent({ name: "Falhou", failed: true }),
];

function names(term: string, routine?: Parameters<typeof arrange>[2]) {
  return arrange(agents, term, routine).map((agent) => agent.name);
}

test("shows failures first, then the next to run, on demand and paused", () => {
  expect(names("")).toEqual(["Falhou", "Antes", "Depois", "Pedido", "Pausado"]);
});

test("finds a name or a task without caring for accents, case or spaces around", () => {
  expect(names("  REUNIOES ")).toEqual(["Pedido"]);
  expect(names("antes")).toEqual(["Antes"]);
  expect(names("nada disso")).toEqual([]);
});

test("filters by routine together with the search", () => {
  expect(names("", "marcada")).toEqual(["Antes", "Depois"]);
  expect(names("", "pausa")).toEqual(["Pausado"]);
  expect(names("reunioes", "marcada")).toEqual([]);
});

test("a paused agent is not on demand", () => {
  expect(routineOf({ paused: true, days: [1] })).toBe("pausa");
  expect(routineOf({ paused: false, days: [] })).toBe("pedido");
});
