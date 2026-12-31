import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { type ColumnDef, useTable } from "@tanstack/react-table";
import { useEffect, useMemo, useRef } from "react";

import {
  DataGrid,
  type DataGridFeatures,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";

import { MAX_EMAIL } from "../auth/credentials";
import { ChevronLeft, ChevronRight, Search } from "../icons/navigation";
import { Mail, ShieldCheck } from "../icons/people";
import { Calendar } from "../icons/status";
import { Avatar } from "../panel/menu/account";
import type { PanelData } from "../panel/model";
import { PAGE_SIZE } from "./model";
import type { Directory, Member } from "./model";
import { UserMenu, useUserActions } from "./user-menu";

const filters = [
  { label: "Todos", value: undefined },
  { label: "Não confirmados", value: "pendentes" },
  { label: "Bloqueados", value: "bloqueados" },
  { label: "Confirmados", value: "confirmados" },
  { label: "Administradores", value: "administradores" },
  { label: "Com sessão", value: "conectados" },
  { label: "Uso hoje", value: "consumo" },
] as const;

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

function EmailSearch() {
  const { busca = "" } = useSearch({ from: "/painel" });
  const navigate = useNavigate({ from: "/painel" });
  const field = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (field.current !== null && document.activeElement !== field.current) {
      field.current.value = busca;
    }
  }, [busca]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function update(value: string) {
    window.clearTimeout(timer.current);
    const term = value.trim();
    timer.current = window.setTimeout(() => {
      navigate({
        to: "/painel",
        search: (prev) => ({
          aba: "usuarios",
          situacao: prev.situacao,
          busca: term === "" ? undefined : term,
        }),
        replace: true,
        resetScroll: false,
      }).catch(() => window.location.reload());
    }, 250);
  }

  return (
    <InputGroup className="list-search">
      <Search aria-hidden="true" />
      <InputGroupInput
        type="search"
        ref={field}
        defaultValue={busca}
        onChange={(event) => update(event.target.value)}
        aria-label="Buscar por e-mail"
        placeholder="Buscar por email"
        maxLength={MAX_EMAIL}
        autoComplete="off"
        spellCheck={false}
      />
    </InputGroup>
  );
}

function UserTools({ total }: { total: number }) {
  const { situacao, busca } = useSearch({ from: "/painel" });

  return (
    <div className="list-tools">
      <EmailSearch />
      <nav aria-label="Filtrar usuários" className="list-filters">
        {filters.map(({ value, label }) => (
          <Button asChild key={label}>
            <Link
              to="/painel"
              search={{ aba: "usuarios", busca, situacao: value }}
              activeOptions={{ exact: true }}
              aria-current={value === situacao ? "true" : undefined}
            >
              {label}
            </Link>
          </Button>
        ))}
      </nav>
      <output className="list-count">
        {total} {total === 1 ? "usuário" : "usuários"}
      </output>
    </div>
  );
}

function Status({ member }: { member: Member }) {
  if (member.blocked) {
    return <Badge className="blocked">Bloqueado</Badge>;
  }

  if (!member.verified) {
    return <Badge className="unverified">Email não confirmado</Badge>;
  }

  return <Badge>Ativo</Badge>;
}

function Pagination() {
  const { busca, situacao } = useSearch({ from: "/painel" });

  return (
    <DataGridPagination
      label="Páginas de usuários"
      className="user-pages"
      renderLink={(pagina, direction) => (
        <Button asChild>
          <Link
            to="/painel"
            search={{ aba: "usuarios", busca, situacao, pagina }}
            aria-label={direction === "previous" ? "Página anterior" : "Próxima página"}
          >
            {direction === "previous" ? <ChevronLeft /> : <ChevronRight />}
          </Link>
        </Button>
      )}
    />
  );
}

type Choose = ReturnType<typeof useUserActions>["choose"];

function userColumns(choose: Choose): ColumnDef<DataGridFeatures, Member>[] {
  return [
    {
      accessorKey: "email",
      header: () => (
        <>
          <Mail />
          E-mail
        </>
      ),
      cell: ({ row: { original: member } }) => (
        <div className="device-name">
          <Avatar account={member} />
          <div>
            <strong dir="ltr">{member.email}</strong>
            <p className="member-detail">
              {member.admin ? "Admin" : "Usuário"} · {member.agents}{" "}
              {member.agents === 1 ? "agente" : "agentes"} · {member.sessions}{" "}
              {member.sessions === 1 ? "sessão" : "sessões"} · {member.used}{" "}
              {member.used === 1 ? "solicitação" : "solicitações"} hoje
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "status",
      header: () => (
        <>
          <ShieldCheck />
          Situação
        </>
      ),
      meta: { cellClassName: "session-state" },
      cell: ({ row }) => <Status member={row.original} />,
    },
    {
      accessorKey: "created",
      header: () => (
        <>
          <Calendar />
          Criado em
        </>
      ),
      meta: { cellClassName: "session-date" },
      cell: ({ row: { original: member } }) => (
        <time dateTime={member.created}>{dateFormat.format(new Date(member.created))}</time>
      ),
    },
    {
      id: "actions",
      header: () => <span className="visually-hidden">Opções</span>,
      meta: { cellClassName: "row-action" },
      cell: ({ row }) => <UserMenu member={row.original} choose={choose} />,
    },
  ];
}

function UserGrid({ directory, choose }: { directory: Directory; choose: Choose }) {
  const columns = useMemo(() => userColumns(choose), [choose]);
  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: directory.rows,
    getRowId: (member) => member.id,
    manualFiltering: true,
    manualPagination: true,
    rowCount: directory.total,
    state: { pagination: { pageIndex: directory.page - 1, pageSize: PAGE_SIZE } },
  });

  return (
    <DataGrid
      table={table}
      recordCount={directory.total}
      tableClassNames={{ base: "devices user-list" }}
    >
      <DataGridTable label="Usuários" />
      <Pagination />
    </DataGrid>
  );
}

function UsersTable({ directory }: { directory: Directory }) {
  const { choose, confirmation } = useUserActions();

  return (
    <>
      {directory.rows.length === 0 ? (
        <Empty className="list-empty">
          <p>Nenhum usuário encontrado.</p>
          <Link to="/painel" search={{ aba: "usuarios" }}>
            Limpar filtros
          </Link>
        </Empty>
      ) : (
        <UserGrid directory={directory} choose={choose} />
      )}
      {confirmation}
    </>
  );
}

export function UsersPage({ account }: { account: PanelData }) {
  const { busca, situacao, pagina } = useSearch({ from: "/painel" });
  if (!account.isAdmin || account.directory === null) {
    return null;
  }

  return (
    <>
      <p className="panel-description">
        Gerencie o acesso ao painel e encerre sessões quando necessário.
      </p>
      <UserTools total={account.directory.total} />
      <UsersTable key={JSON.stringify([busca, situacao, pagina])} directory={account.directory} />
    </>
  );
}
