import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { Plus } from "../../icons/navigation";
import type { PanelData } from "../../panel/model";
import { MAX_AGENTS, type Profile } from "../model";
import { AgentTile } from "./card";
import { type Filters, RoutineFilter, SearchField, useFilters } from "./filters";
import { FirstAgent } from "./first";
import { arrange } from "./order";

function CreateLink({ full }: { full: boolean }) {
  if (full) {
    return (
      <Button
        type="button"
        size="agent"
        variant="primary"
        className="agent-create"
        disabled
        aria-describedby="agent-limit"
      >
        <Plus /> Criar agente
      </Button>
    );
  }

  return (
    <Link
      to="/painel"
      search={{ aba: "agentes", criar: "zero" }}
      state={{ openedEditor: true }}
      className="ag-btn panel-primary agent-create"
    >
      <Plus /> Criar agente
    </Link>
  );
}

function resultMessage(found: number, filters: Filters) {
  if (filters.term.trim() === "" && filters.routine === undefined) {
    return "";
  }

  return found === 1 ? "1 agente encontrado" : `${found} agentes encontrados`;
}

// A card that leaves the list takes the focus with it, so the next one receives it.
function focusAfter(gone: string, shown: Profile[]) {
  const index = shown.findIndex((agent) => agent.id === gone);
  const next = shown[index + 1] ?? shown[index - 1];

  requestAnimationFrame(() => {
    const target =
      document.getElementById(`agent-${next?.id ?? ""}`) ?? document.querySelector("main h1");
    if (target instanceof HTMLElement) {
      target.focus();
    }
  });
}

function useFollow(filters: Filters, shown: Profile[]) {
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  }, [filters]);

  // Pausing or resuming can take the card out of the chosen filter.
  return function follow(agent: Profile) {
    const { term, routine } = latest.current;
    const moved = term !== filters.term || routine !== filters.routine;
    // The answer can arrive after the person has already searched for something else.
    if (routine === undefined || moved) {
      return;
    }

    if (shown.length === 1) {
      filters.clear();
    }

    focusAfter(agent.id, shown);
  };
}

export function AgentsHome({ account: { agents, asOf } }: { account: PanelData }) {
  const filters = useFilters();
  const several = agents.length > 1;
  const shown = several ? arrange(agents, filters.term, filters.routine) : agents;
  const full = agents.length >= MAX_AGENTS;
  const follow = useFollow(filters, shown);

  if (agents.length === 0) {
    return <FirstAgent />;
  }

  return (
    <div className="agent-home">
      <div className="agent-bar">
        <p className="agent-bar-title" aria-hidden="true">
          Meus agentes
        </p>
        {several && <SearchField filters={filters} />}
        {several && <RoutineFilter agents={agents} filters={filters} />}
        <CreateLink full={full} />
      </div>
      {full && (
        <p id="agent-limit" className="agent-limit">
          Você já tem {MAX_AGENTS} agentes, o máximo. Exclua um para criar outro.
        </p>
      )}
      <output className="visually-hidden">{several && resultMessage(shown.length, filters)}</output>
      {shown.length === 0 ? (
        <div className="agent-none">
          <h2>Nenhum agente encontrado</h2>
          <Button type="button" className="text-link" onClick={filters.clear}>
            Mostrar todos
          </Button>
        </div>
      ) : (
        <ul className="agent-tiles">
          {shown.map((agent) => (
            <AgentTile
              key={agent.id}
              agent={agent}
              now={asOf}
              paused={() => follow(agent)}
              removed={() => {
                focusAfter(agent.id, shown);
                toast(`${agent.name} foi excluído.`);
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
