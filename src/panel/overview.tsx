import { Link, useSearch } from "@tanstack/react-router";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Ellipsis, Search } from "../icons/navigation";
import { Laptop, MonitorSmartphone, ShieldCheck, Smartphone } from "../icons/people";
import { Clock } from "../icons/status";
import { formatDate, type PanelData } from "./model";
import { SessionDetails } from "./session-details";
import { useChange } from "./use-change";

type Session = PanelData["sessions"][number];

const filters = [
  { label: "Todas", value: undefined },
  { label: "Sessão atual", value: "atual" },
  { label: "Outras", value: "outras" },
] as const;

function SessionRow({ session }: { session: Session }) {
  const { device, browser, started, current } = session;
  const Icon = /Android|iOS|iPadOS/.test(device) ? Smartphone : Laptop;

  return (
    <TableRow>
      <TableHead scope="row" aria-label={`${browser} · ${device}`}>
        <div className="device-name">
          <span>
            <Icon aria-hidden="true" />
          </span>
          <strong>
            {browser} · {device}
          </strong>
        </div>
      </TableHead>
      <TableCell className="session-state">
        <Badge>{current ? "Atual" : "Ativa"}</Badge>
      </TableCell>
      <TableCell className="session-date">
        <time dateTime={started} title={`${formatDate(started, true)} (Brasília)`}>
          {formatDate(started, true)}
        </time>
      </TableCell>
      <TableCell className="row-action">
        <SessionDetails session={session}>
          <Button type="button" size="icon" aria-label={`Detalhes de ${browser} em ${device}`}>
            <Ellipsis />
          </Button>
        </SessionDetails>
      </TableCell>
    </TableRow>
  );
}

function SessionTable({ sessions }: Pick<PanelData, "sessions">) {
  return (
    <Table className="devices" aria-label="Sessões ativas">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">
            <MonitorSmartphone />
            Dispositivo
          </TableHead>
          <TableHead scope="col">
            <ShieldCheck />
            Situação
          </TableHead>
          <TableHead scope="col">
            <Clock />
            Início <span className="visually-hidden">em horário de Brasília</span>
          </TableHead>
          <TableHead scope="col">
            <span className="visually-hidden">Detalhes</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sessions.map((session, index) => (
          <SessionRow key={session.started + index} session={session} />
        ))}
      </TableBody>
    </Table>
  );
}

function SessionFilters() {
  const { filtro } = useSearch({ from: "/painel" });

  return (
    <nav className="list-filters" aria-label="Filtrar sessões">
      {filters.map(({ value, label }) => (
        <Link
          key={label}
          to="/painel"
          search={(prev) => ({ ...prev, filtro: value })}
          state
          replace
          resetScroll={false}
          activeOptions={{ exact: true }}
          aria-current={filtro === value ? "true" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function SessionList({ sessions }: Pick<PanelData, "sessions">) {
  const { filtro } = useSearch({ from: "/painel" });
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const results = sessions.filter(
    ({ device, browser, current }) =>
      (filtro === undefined || (filtro === "atual") === current) &&
      `${browser} ${device}`.toLowerCase().includes(term),
  );

  return (
    <>
      <div className="list-tools">
        <InputGroup className="list-search">
          <Search aria-hidden="true" />
          <InputGroupInput
            type="search"
            aria-label="Buscar dispositivo"
            placeholder="Buscar dispositivo"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={128}
          />
        </InputGroup>
        <SessionFilters />
        <output className="list-count">
          {results.length} {results.length === 1 ? "sessão" : "sessões"}
        </output>
      </div>
      {results.length > 0 ? (
        <SessionTable sessions={results} />
      ) : (
        <Empty className="list-empty">
          <p>Nenhuma sessão encontrada.</p>
          <Link
            to="/painel"
            search={(prev) => ({ ...prev, filtro: undefined })}
            state
            replace
            resetScroll={false}
            onClick={() => setQuery("")}
          >
            Limpar filtros
          </Link>
        </Empty>
      )}
    </>
  );
}

export function Sessions({ account }: { account: PanelData }) {
  const { onSubmit, status, pending, saving, clear } = useChange("sessions");
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <h3>Sessões ativas</h3>
      <p className="panel-description">Veja onde sua conta está conectada.</p>
      <SessionList sessions={account.sessions} />
      {account.sessions.length > 1 && (
        <form method="post" className="panel-actions" onSubmit={onSubmit}>
          {!confirm && (
            <Button type="button" variant="secondary" onClick={() => setConfirm(true)}>
              Encerrar outras sessões
            </Button>
          )}
          {confirm && (
            <>
              <p>Você precisará entrar novamente nos outros dispositivos.</p>
              <Button disabled={pending} type="submit" variant="primary" aria-busy={saving}>
                {saving ? "Encerrando…" : "Confirmar e encerrar"}
              </Button>
              <Button
                disabled={pending}
                type="button"
                variant="secondary"
                onClick={() => {
                  clear();
                  setConfirm(false);
                }}
              >
                Cancelar
              </Button>
            </>
          )}
        </form>
      )}
      {status}
    </>
  );
}
