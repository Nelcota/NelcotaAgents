import type { readReport } from "./queries.server";

export type Report = Awaited<ReturnType<typeof readReport>>;
export type Metrics = Extract<Report, { aba: "admin" }>;
type Day = Metrics["days"][number];

export function summarize(days: Day[]) {
  const sum = (key: Exclude<keyof Day, "date">) => days.reduce((total, row) => total + row[key], 0);
  const done = sum("done");
  const failed = sum("failed");
  const closed = done + failed;
  const runs = sum("runs");

  return {
    done,
    failed,
    runs,
    running: runs - closed,
    success: closed === 0 ? null : done / closed,
    users: sum("users"),
    agents: sum("agents"),
    scheduled: sum("scheduled"),
    usage: sum("usage"),
  };
}

// ISO dates and nonnegative integers only. Never include user text in spreadsheet cells.
export function exportDaily(days: Day[]) {
  return [
    "Data;Cadastros;Agentes criados;Execuções;Concluídas;Falhas;Em andamento;Agendadas;Manuais;Cota usada",
    ...days.map(({ date, users, agents, runs, done, failed, scheduled, usage }) =>
      [
        date,
        users,
        agents,
        runs,
        done,
        failed,
        runs - done - failed,
        scheduled,
        runs - scheduled,
        usage,
      ].join(";"),
    ),
  ].join("\r\n");
}
