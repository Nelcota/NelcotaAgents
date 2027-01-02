import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { flower, petals } from "../../agents/flower/design";
import { Mascot } from "../../agents/flower/toy";
import { ArrowUpRight, Bot, ChevronRight, Runs } from "../../icons/navigation";
import { Users } from "../../icons/people";
import { Failure } from "../../icons/status";
import { Plot } from "../../panel/illustrations";
import type { DirectoryQuery, ReportQuery } from "../model";
import { exportDaily, type Metrics, summarize } from "./summary";

const counts = new Intl.NumberFormat("pt-BR");
const percentage = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const operator = {
  ...flower,
  fur: petals[4][1],
  hat: "none",
  eyewear: "round",
  audio: "headphones",
} as const;
const indicators = [
  { id: "runs", label: "Execuções", icon: Runs },
  { id: "users", label: "Novos usuários", icon: Users },
  { id: "agents", label: "Agentes criados", icon: Bot },
  { id: "failed", label: "Falhas", icon: Failure },
] as const;
type Metric = (typeof indicators)[number];
type Totals = ReturnType<typeof summarize>;
type Period = ReportQuery["periodo"];

async function copyReport(report: Metrics) {
  await navigator.clipboard.writeText(exportDaily(report.days).replaceAll(";", "\t"));
  toast.success("Dados diários copiados. Cole na sua planilha.");
}

function Comparison({
  value,
  prior,
  negative,
}: {
  value: number;
  prior: number;
  negative: boolean;
}) {
  if (prior === value) {
    return <small>Sem variação</small>;
  }

  const up = value > prior;
  const change = prior === 0 ? "Novo" : percentage.format(Math.abs(value - prior) / prior);

  return (
    <small data-tone={up === negative ? "warning" : "success"}>
      {prior > 0 && (up ? "↑ " : "↓ ")}
      {change} <span>antes {counts.format(prior)}</span>
    </small>
  );
}

function Trend({ report, current }: { report: Metrics; current: Totals }) {
  const [selected, select] = useState<Metric>(indicators[0]);
  const prior = summarize(report.previous);
  const days = report.days.map((row) => ({
    label: day.format(new Date(row.date)),
    count: row[selected.id],
  }));
  const empty = current[selected.id] === 0;

  return (
    <section className="admin-trend" aria-label="Evolução diária">
      <div className="report-choices">
        {indicators.map((item) => {
          const { id, label, icon: Icon } = item;

          return (
            <Button
              key={id}
              type="button"
              aria-pressed={id === selected.id}
              onClick={() => select(item)}
            >
              <span>
                <Icon />
                {label}
              </span>
              <strong>{counts.format(current[id])}</strong>
              <Comparison value={current[id]} prior={prior[id]} negative={id === "failed"} />
            </Button>
          );
        })}
      </div>
      <div className="report-chart">
        <div className="report-row">
          <h2 aria-live="polite">{selected.label} por dia</h2>
          <span>Comparado aos {days.length} dias anteriores</span>
        </div>
        <div className="trend-grid" data-warning={selected.id === "failed"}>
          {empty && <p>Nenhum registro neste período.</p>}
          <Plot days={days} />
        </div>
      </div>
    </section>
  );
}

type Snapshot = Metrics["snapshot"];

function Quota({ snapshot }: { snapshot: Snapshot }) {
  const { limits, used, configured, overdue } = snapshot;
  const disabled = limits.project === 0 || limits.personal === 0;
  const full = used >= limits.project;

  return (
    <section className="report-box project-quota">
      <div className="report-row">
        <div>
          <h2>Cota de hoje</h2>
          <p>
            <strong>{counts.format(used)}</strong> / {counts.format(limits.project)}
          </p>
        </div>
        <Mascot look={operator} />
      </div>
      <progress
        value={Math.min(used, limits.project)}
        max={Math.max(1, limits.project)}
        aria-label="Cota diária utilizada"
        data-full={full}
      />
      <p>{counts.format(limits.personal)} por conta · Renova à meia-noite</p>
      <Link className="usage-link" to="/painel" search={{ aba: "usuarios", situacao: "consumo" }}>
        Consumo por conta <ArrowUpRight />
      </Link>
      <dl>
        <div>
          <dt>IA da Nelcota</dt>
          <dd data-tone={configured ? "success" : "warning"}>
            {configured ? "Chave configurada" : "Sem chave"}
          </dd>
        </div>
        <div>
          <dt>Rotinas ativas</dt>
          <dd>{snapshot.scheduled}</dd>
        </div>
        <div>
          <dt>Em pausa</dt>
          <dd>{snapshot.paused}</dd>
        </div>
        <div>
          <dt>Atraso acima de 2 min</dt>
          <dd data-tone={overdue > 0 ? "warning" : undefined}>{overdue}</dd>
        </div>
      </dl>
      {disabled && <p data-tone="warning">Execuções desativadas pelo limite diário.</p>}
      {!disabled && full && <p data-tone="warning">Cota do projeto esgotada.</p>}
      {overdue > 0 && <p data-tone="warning">Verifique o serviço de agendamento.</p>}
    </section>
  );
}

function Access({ snapshot: s }: { snapshot: Snapshot }) {
  const links: [string, number, DirectoryQuery["situacao"]][] = [
    ["Usuários", s.users, undefined],
    ["Administradores", s.admins, "administradores"],
    ["Com sessão ativa", s.connected, "conectados"],
    ["E-mail confirmado", s.users - s.pending - s.blocked, "confirmados"],
    ["E-mail não confirmado", s.pending, "pendentes"],
    ["Bloqueados", s.blocked, "bloqueados"],
  ];

  return (
    <section className="report-box">
      <h2>Contas e acessos</h2>
      <p>
        {s.sessions} {s.sessions === 1 ? "sessão ativa" : "sessões ativas"} agora
      </p>
      <nav aria-label="Contas por situação">
        {links.map(([label, value, situacao]) => (
          <Link key={label} to="/painel" search={{ aba: "usuarios", situacao }}>
            {label}
            <strong>{counts.format(value)}</strong>
            <ChevronRight />
          </Link>
        ))}
      </nav>
    </section>
  );
}

function Performance({ totals: t, periodo }: { totals: Totals; periodo: Period }) {
  const links = [
    ["Concluídas", t.done, { resultado: "done" }],
    ["Falhas", t.failed, { resultado: "failed" }],
    ["Em andamento", t.running, { resultado: "running" }],
    ["Manuais", t.runs - t.scheduled, { origem: "manual" }],
    ["Agendadas", t.scheduled, { origem: "agendada" }],
  ] as const;

  return (
    <section className="report-box">
      <h2>Taxa de sucesso</h2>
      <p className="success-value">
        {t.success === null ? "Sem resultados" : percentage.format(t.success)}
      </p>
      <p>Entre as execuções encerradas</p>
      <nav aria-label="Execuções por situação e origem">
        {links.map(([label, value, filter]) => (
          <Link key={label} to="/painel" search={{ aba: "execucoes", periodo, ...filter }}>
            {label}
            <strong data-tone={label === "Falhas" && value > 0 ? "warning" : undefined}>
              {counts.format(value)}
            </strong>
            <ChevronRight />
          </Link>
        ))}
      </nav>
    </section>
  );
}

export function MetricsPage({ report, periodo }: { report: Metrics; periodo: Period }) {
  const current = summarize(report.days);
  const { agents, owners } = report.snapshot;

  return (
    <>
      <div className="admin-grid">
        <Trend report={report} current={current} />
        <Quota snapshot={report.snapshot} />
        <Performance totals={current} periodo={periodo} />
        <Access snapshot={report.snapshot} />
        <section className="report-box">
          <h2>Agentes</h2>
          <p>
            {counts.format(agents)} no total · {counts.format(owners)}{" "}
            {owners === 1 ? "criador" : "criadores"}
          </p>
          <dl>
            <div>
              <dt>Cota usada em {periodo} dias</dt>
              <dd>{counts.format(current.usage)}</dd>
            </div>
          </dl>
          <p>
            A cota inclui tentativas de agentes excluídos. O histórico e o gráfico mostram os
            agentes que ainda existem.
          </p>
          <nav aria-label="Históricos">
            <Button
              type="button"
              onClick={() => {
                copyReport(report).catch(() =>
                  toast.error("Não foi possível copiar. Use Exportar CSV."),
                );
              }}
            >
              Copiar para planilha
            </Button>
            <Link to="/painel" search={{ aba: "execucoes", periodo }}>
              Ver execuções <ArrowUpRight />
            </Link>
            <Link to="/painel" search={{ aba: "auditoria", periodo }}>
              Ver auditoria <ArrowUpRight />
            </Link>
          </nav>
        </section>
      </div>
    </>
  );
}
