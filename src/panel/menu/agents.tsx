import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { chatWith } from "../../agents/chat/functions";
import { MAX_AGENTS, type Profile } from "../../agents/model";
import { AgentPortrait } from "../../agents/portrait";
import { presets } from "../../agents/presets";
import { Bots, ChevronRight, Plus } from "../../icons/navigation";
import { visibleAgents } from "./visible";

function stateOf({ paused, failed }: Profile) {
  if (paused) {
    return "Em pausa";
  }

  return failed ? "Falhou" : undefined;
}

function AgentLink({ agent, current }: { agent: Profile; current: boolean }) {
  const state = stateOf(agent);

  return (
    <Link
      to="/painel"
      search={{ aba: "agentes", agente: agent.id }}
      className="nav-item"
      title={agent.name}
      aria-current={current ? "page" : undefined}
    >
      <AgentPortrait look={agent.appearance} video={agent.name === "VSL"} />
      <span className="nav-label">{agent.name}</span>
      {state !== undefined && <small className="nav-label">{state}</small>}
    </Link>
  );
}

function NewAgent({ agents }: { agents: Profile[] }) {
  const navigate = useNavigate();
  const failed = () => window.location.assign("/painel?aba=agentes");

  if (agents.length >= MAX_AGENTS) {
    const label = `Limite de ${MAX_AGENTS} agentes`;

    return (
      <Button type="button" className="nav-item nav-quiet" title={label} disabled>
        <Plus />
        <span className="nav-label">{label}</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="nav-item nav-quiet" title="Novo agente">
        <Plus />
        <span className="nav-label">Novo agente</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="panel-dialog stage-menu nav-menu"
        side="right"
        align="end"
        sideOffset={10}
        collisionPadding={8}
      >
        <DropdownMenuItem
          onSelect={() => {
            navigate({
              to: "/painel",
              search: { aba: "agentes", criar: "zero" },
              state: { openedEditor: true },
            }).catch(failed);
          }}
        >
          <Plus /> <strong>Criar do zero</strong>
        </DropdownMenuItem>
        <DropdownMenuLabel>Conversar com um modelo</DropdownMenuLabel>
        {presets.map((preset) => (
          <DropdownMenuItem
            key={preset.name}
            onSelect={() => {
              navigate({ to: "/painel", search: chatWith(preset, agents) }).catch(failed);
            }}
          >
            <AgentPortrait look={preset.appearance} />
            <span>
              <strong>{preset.role}</strong>
              <small>com {preset.name}</small>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function More({ hidden, open, toggle }: { hidden: number; open: boolean; toggle: () => void }) {
  if (hidden === 0 && !open) {
    return null;
  }

  const label = open ? "Mostrar menos" : `Mostrar mais ${hidden}`;

  return (
    <Button type="button" className="nav-item nav-quiet" title={label} onClick={toggle}>
      <Bots />
      <span className="nav-label">{label}</span>
    </Button>
  );
}

// The page link comes from the menu, which knows when it is the current page.
export function AgentMenu({
  agents,
  children,
}: {
  agents: Profile[];
  children: (state: { inside: boolean; folded: boolean }) => ReactNode;
}) {
  const { agente, modelo } = useSearch({ from: "/painel" });
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const current = agents.find(
    ({ id, model }) => id === agente || (model !== null && model === modelo),
  );
  const { shown, hidden } = visibleAgents(agents, current, all);
  const action = open ? "Recolher agentes" : "Mostrar agentes";

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="nav-group">
      <div className="nav-row">
        {children({ inside: current !== undefined, folded: !open })}
        {agents.length > 0 && (
          <CollapsibleTrigger className="nav-fold" aria-label={action} title={action}>
            <ChevronRight />
          </CollapsibleTrigger>
        )}
      </div>
      <CollapsibleContent className="nav-agents">
        {shown.map((agent) => (
          <AgentLink key={agent.id} agent={agent} current={agent === current} />
        ))}
        <More hidden={hidden} open={all} toggle={() => setAll(!all)} />
        <NewAgent agents={agents} />
      </CollapsibleContent>
    </Collapsible>
  );
}
