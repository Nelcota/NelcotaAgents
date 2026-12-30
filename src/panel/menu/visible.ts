const ALWAYS_SHOWN = 5;

// The first ones keep their places. The open agent joins them instead of replacing one.
export function visibleAgents<T>(agents: readonly T[], current: T | undefined, all: boolean) {
  if (all) {
    return { shown: agents, hidden: 0 };
  }

  const first = agents.slice(0, ALWAYS_SHOWN);
  const shown = current === undefined || first.includes(current) ? first : [...first, current];

  return { shown, hidden: agents.length - shown.length };
}
