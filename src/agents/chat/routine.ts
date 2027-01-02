import type { Result } from "../model";

const zone = { timeZone: "America/Sao_Paulo" } as const;
const outcomes = { running: "em andamento", done: "concluída", failed: "falhou" } as const;

function dayOf(moment: Date) {
  return moment.toLocaleDateString("pt-BR", { ...zone, day: "2-digit", month: "2-digit" });
}

export function describeRoutine(run: Pick<Result, "started" | "status">, now = new Date()) {
  const moment = new Date(run.started);
  const time = moment.toLocaleTimeString("pt-BR", { ...zone, timeStyle: "short" });
  const day = dayOf(moment) === dayOf(now) ? "hoje" : dayOf(moment);

  return `Rotina de ${day}, ${time}: ${outcomes[run.status]}`;
}
