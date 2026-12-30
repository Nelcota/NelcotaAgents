import { useState } from "react";

import { Button } from "@/components/ui/button";

import type { PanelData } from "./model";

const day = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });
const dayLength = 86_400_000;
const periods = [7, 14, 30] as const;

function series({ asOf, sessions }: PanelData, length: number) {
  const counts = new Map<string, number>();

  for (const session of sessions) {
    const key = day.format(new Date(session.started));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from({ length }, (_, i) => {
    const label = day.format(new Date(Date.parse(asOf) - (length - 1 - i) * dayLength));

    return { label, count: counts.get(label) ?? 0 };
  });
}

export function ActivityChart({ account }: { account: PanelData }) {
  const [period, setPeriod] = useState<(typeof periods)[number]>(7);
  const days = series(account, period);

  return (
    <section className="activity-chart">
      <div className="card-heading">
        <h2>Atividade</h2>
        <fieldset className="chart-period" aria-label="Período">
          {periods.map((value) => (
            <Button
              key={value}
              type="button"
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {value} dias
            </Button>
          ))}
        </fieldset>
      </div>
      <p>Sessões ativas por data de início</p>
      <Plot days={days} />
    </section>
  );
}

export function Plot({ days }: { days: ReturnType<typeof series> }) {
  const peak = Math.max(1, ...days.map(({ count }) => count));
  const interval = Math.ceil(days.length / 7);

  return (
    <ol className="plot" data-period={days.length}>
      {days.map(({ label, count }, index) => (
        <li key={label} title={`${label} · ${count}`}>
          <span className="visually-hidden">
            {label} · {count}
          </span>
          <span
            className="bar"
            aria-hidden="true"
            data-zero={count === 0}
            style={{ height: `${(count * 100) / peak}%` }}
          >
            <span>{count}</span>
          </span>
          {((index % interval === 0 && index <= days.length - 1 - interval) ||
            index === days.length - 1) && (
            <span className="plot-date" aria-hidden="true">
              {label.slice(0, 5)}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
