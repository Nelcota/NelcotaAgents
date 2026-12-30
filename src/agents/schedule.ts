// ISO numbers, the same that PostgreSQL returns for isodow: Monday is 1 and Sunday is 7.
export const weekdays = [
  { day: 1, name: "segunda", short: "Seg" },
  { day: 2, name: "terça", short: "Ter" },
  { day: 3, name: "quarta", short: "Qua" },
  { day: 4, name: "quinta", short: "Qui" },
  { day: 5, name: "sexta", short: "Sex" },
  { day: 6, name: "sábado", short: "Sáb" },
  { day: 7, name: "domingo", short: "Dom" },
] as const;
export const workdays = [1, 2, 3, 4, 5];

const DAY_MS = 86400000;
const zone = "America/Sao_Paulo";
const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, dateStyle: "short" });
const clock = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, timeStyle: "short" });
const longDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

// A calendar day in Brasília, kept at midnight UTC so that adding days never crosses an offset.
function localDay(moment: Date) {
  return Date.parse(`${dateParts.format(moment)}T00:00:00Z`);
}

function isoDay(day: number) {
  const weekday = new Date(day).getUTCDay();

  return weekday === 0 ? 7 : weekday;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function describeDays(days: readonly number[]) {
  if (days.length === 0) {
    return "Sob demanda";
  }

  if (days.length === weekdays.length) {
    return "Todos os dias";
  }

  if (days.length === workdays.length && workdays.every((day) => days.includes(day))) {
    return "Segunda a sexta";
  }

  const chosen = weekdays.filter(({ day }) => days.includes(day));
  const [only] = chosen;
  if (chosen.length === 1 && only !== undefined) {
    return `Toda ${only.name}`.replace(/^Toda (sábado|domingo)$/, "Todo $1");
  }

  return chosen.map(({ short }) => short).join(", ");
}

export function describeSlot(slot: string, now: string) {
  const moment = new Date(slot);
  const day = localDay(moment);
  const distance = Math.round((day - localDay(new Date(now))) / DAY_MS);
  const near = ["Hoje", "Amanhã"][distance];
  const name = weekdays.find((item) => item.day === isoDay(day))?.name ?? "";

  return `${near ?? capitalize(name)} às ${clock.format(moment)}`;
}

// Only a preview while editing. The database decides the real slot when the agent is saved.
export function previewRun(days: readonly number[], time: string, now: Date) {
  const today = localDay(now);
  const passed = clock.format(now) >= time;

  for (let ahead = passed ? 1 : 0; ahead <= weekdays.length; ahead += 1) {
    const day = today + ahead * DAY_MS;
    if (days.includes(isoDay(day))) {
      return `${longDate.format(day)}, às ${time}`;
    }
  }

  return null;
}
