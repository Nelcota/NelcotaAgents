import { Link, useRouter, useRouterState, useSearch } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Download, Refresh } from "../../icons/actions";
import { ChevronLeft, ChevronRight } from "../../icons/navigation";
import { Calendar } from "../../icons/status";
import { formatDate, pages, type PanelData } from "../../panel/model";
import { periods, type ReportQuery } from "../model";
import { MetricsPage } from "./metrics";
import { exportDaily, type Metrics, type Report } from "./summary";

type History = Exclude<Report, Metrics>;
const states = { done: "Concluída", failed: "Falhou", running: "Em andamento" };
const actions = { block: "Bloqueio", unblock: "Desbloqueio", revoke: "Sessões encerradas" };
const descriptions = {
  execucoes: "Consulte o resultado de cada execução sem abrir instruções ou respostas privadas.",
  auditoria: "Ações concluídas no painel desde a ativação da auditoria.",
};

function DownloadLink({ report }: { report: Metrics }) {
  const content = "\uFEFF" + exportDaily(report.days);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (link.current === null) {
      return;
    }

    const csv = new Blob([content], { type: "text/csv;charset=utf-8" });
    const href = URL.createObjectURL(csv);
    link.current.href = href;

    return () => URL.revokeObjectURL(href);
  }, [content]);

  return (
    <a
      className="panel-primary"
      download={`nelcota-${report.days.length}d-${report.days.at(-1)?.date}.csv`}
      ref={link}
      href={`data:text/csv;charset=utf-8,${encodeURIComponent(content)}`}
    >
      <Download />
      Exportar CSV
    </a>
  );
}

function Header({ report, asOf }: { report: Report; asOf: string }) {
  const router = useRouter();
  const loading = useRouterState({ select: (state) => state.isLoading });
  const { periodo = 7 } = useSearch({ from: "/painel" });

  return (
    <header className="report-row report-header">
      <output className="last-update">
        {loading ? "Atualizando…" : `Atualizado em ${formatDate(asOf, true)} · Brasília`}
        <Button
          type="button"
          size="icon"
          aria-label="Atualizar dados"
          title="Atualizar dados"
          disabled={loading}
          onClick={() => {
            router
              .invalidate({ sync: true })
              .catch(() => toast.error("Não foi possível atualizar os dados."));
          }}
        >
          <Refresh />
        </Button>
      </output>
      <div className="report-actions">
        <nav aria-label="Período do relatório">
          <Calendar />
          {periods.map((days) => (
            <Link
              key={days}
              to="/painel"
              search={(prev) => ({ ...prev, periodo: days, pagina: undefined })}
              activeOptions={{ exact: true }}
              aria-current={periodo === days ? "true" : undefined}
            >
              {days} dias
            </Link>
          ))}
        </nav>
        {report.aba === "admin" && <DownloadLink report={report} />}
      </div>
    </header>
  );
}

function Filters({ aba }: { aba: History["aba"] }) {
  const { origem, resultado, evento, periodo = 7 } = useSearch({ from: "/painel" });
  if (aba === "auditoria") {
    return (
      <nav aria-label="Tipo de ação" className="list-filters">
        {([undefined, "block", "unblock", "revoke"] as const).map((key) => (
          <Link
            key={key ?? "all"}
            to="/painel"
            search={{ aba, periodo, evento: key }}
            activeOptions={{ exact: true }}
            aria-current={evento === key ? "true" : undefined}
          >
            {key === undefined ? "Todas" : actions[key]}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <>
      <nav aria-label="Resultado" className="list-filters">
        {([undefined, "done", "failed", "running"] as const).map((key) => (
          <Link
            key={key ?? "all"}
            to="/painel"
            search={{ aba, periodo, origem, resultado: key }}
            activeOptions={{ exact: true }}
            aria-current={resultado === key ? "true" : undefined}
          >
            {key === undefined ? "Todas" : states[key]}
          </Link>
        ))}
      </nav>
      <nav aria-label="Origem" className="list-filters">
        {(
          [
            ["Qualquer origem", undefined],
            ["Manual", "manual"],
            ["Agendada", "agendada"],
          ] as const
        ).map(([label, key]) => (
          <Link
            key={label}
            to="/painel"
            search={{ aba, periodo, resultado, origem: key }}
            activeOptions={{ exact: true }}
            aria-current={origem === key ? "true" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

function ReportTable({ report }: { report: History }) {
  const headers =
    report.aba === "execucoes"
      ? ["Início", "Conta", "Agente", "Origem", "Resultado"]
      : ["Data", "Administrador", "Conta afetada", "Ação"];

  return (
    <Table className="report-table" aria-label={pages[report.aba].label}>
      <TableHeader>
        <TableRow>
          {headers.map((label) => (
            <TableHead key={label}>{label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {report.aba === "execucoes" &&
          report.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell data-label="Início">{formatDate(row.started, true)}</TableCell>
              <TableCell data-label="Conta">{row.email}</TableCell>
              <TableCell data-label="Agente">
                <code title={row.agent}>#{row.agent.slice(0, 8)}</code>
              </TableCell>
              <TableCell data-label="Origem">{row.scheduled ? "Agendada" : "Manual"}</TableCell>
              <TableCell data-label="Resultado">
                <div>
                  <span data-state={row.status}>{states[row.status]}</span>
                  {row.reason != null && <p>{row.reason}</p>}
                </div>
              </TableCell>
            </TableRow>
          ))}
        {report.aba === "auditoria" &&
          report.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell data-label="Data">{formatDate(row.started, true)}</TableCell>
              <TableCell data-label="Administrador">{row.actor ?? "Conta removida"}</TableCell>
              <TableCell data-label="Conta afetada">{row.target ?? "Conta removida"}</TableCell>
              <TableCell data-label="Ação">{actions[row.action]}</TableCell>
            </TableRow>
          ))}
      </TableBody>
    </Table>
  );
}

function HistoryPage({ report, periodo }: { report: History; periodo: ReportQuery["periodo"] }) {
  const { aba, page, pages: pageCount, total } = report;

  return (
    <>
      <p className="panel-description">{descriptions[aba]}</p>
      <div className="report-row history-tools">
        <Filters aba={aba} />
        <output>
          {total.toLocaleString("pt-BR")} {total === 1 ? "registro" : "registros"}
        </output>
      </div>
      {report.rows.length === 0 ? (
        <div className="list-empty">
          <p>Nenhum registro para este período e filtros.</p>
          <Link to="/painel" search={{ aba, periodo }}>
            Limpar filtros
          </Link>
        </div>
      ) : (
        <ReportTable report={report} />
      )}
      {pageCount > 1 && (
        <nav className="user-pages" aria-label="Páginas do histórico">
          {page > 1 && (
            <Link
              to="/painel"
              aria-label="Página anterior"
              search={(prev) => ({ ...prev, pagina: page - 1 })}
            >
              <ChevronLeft />
            </Link>
          )}
          <span>
            Página {page} de {pageCount}
          </span>
          {page < pageCount && (
            <Link
              to="/painel"
              aria-label="Próxima página"
              search={(prev) => ({ ...prev, pagina: page + 1 })}
            >
              <ChevronRight />
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export function ReportPage({ account }: { account: PanelData }) {
  const { periodo = 7 } = useSearch({ from: "/painel" });
  const { report } = account;
  if (!account.isAdmin || report === null) {
    return null;
  }

  return (
    <div className="admin-reports">
      <Header report={report} asOf={account.asOf} />
      {report.aba === "admin" ? (
        <MetricsPage report={report} periodo={periodo} />
      ) : (
        <HistoryPage report={report} periodo={periodo} />
      )}
    </div>
  );
}
