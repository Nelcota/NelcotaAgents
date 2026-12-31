import type { Profile } from "../model";

export const routines = ["marcada", "pedido", "pausa"] as const;
export type Routine = (typeof routines)[number];
export const routineNames = {
  marcada: "Com rotina",
  pedido: "Sob demanda",
  pausa: "Em pausa",
} satisfies Record<Routine, string>;

const places = { marcada: 0, pedido: 1, pausa: 2 } satisfies Record<Routine, number>;

export function routineOf({ paused, days }: Pick<Profile, "paused" | "days">): Routine {
  if (paused) {
    return "pausa";
  }

  return days.length === 0 ? "pedido" : "marcada";
}

function plain(text: string) {
  return text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();
}

// What failed needs attention first, then the agent that works the soonest.
function rankOf(agent: Profile) {
  return [agent.failed ? 0 : 1, places[routineOf(agent)], agent.nextAt ?? ""].join(" ");
}

export function arrange(agents: readonly Profile[], term: string, routine?: Routine) {
  const wanted = plain(term.trim());

  return agents
    .filter((agent) => routine === undefined || routineOf(agent) === routine)
    .filter(({ name, task }) => plain(name).includes(wanted) || plain(task).includes(wanted))
    .toSorted((a, b) => rankOf(a).localeCompare(rankOf(b)));
}
