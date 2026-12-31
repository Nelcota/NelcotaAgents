import { Link, useSearch } from "@tanstack/react-router";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardContent, CardHeader } from "@/components/ui/card";

import { ArrowRight, Plus } from "../icons/navigation";
import type { PanelData } from "../panel/model";
import { starter } from "./cast/design";
import { AgentDetail } from "./detail";
import { Editor } from "./editor";
import { Launcher } from "./launcher";
import { type Definition, MAX_AGENTS, type Profile, rhythmNames } from "./model";
import { AgentPortrait } from "./portrait";
import { presets } from "./presets";

function Templates() {
  return (
    <section className="agent-section">
      <h2>Comece com um modelo</h2>
      <div className="agent-grid">
        {presets.map(({ role, description, ...preset }) => (
          <Link
            key={preset.name}
            to="/painel"
            search={{ aba: "agentes", modelo: preset.name }}
            className="agent-card"
          >
            <CardContent className="agent-art">
              <AgentPortrait look={preset.appearance} video={preset.name === "VSL"} large />
            </CardContent>
            <CardHeader className="agent-caption">
              <h3>{preset.name}</h3>
              <Badge>{role}</Badge>
            </CardHeader>
            <p>{description}</p>
            <span className="agent-open">
              Usar modelo <ArrowRight />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const blank: Definition = {
  name: "",
  appearance: starter,
  instructions: "",
  task: "",
  rhythm: "manual",
  time: "09:00",
};

function Personal({ agents }: { agents: Profile[] }) {
  return (
    <div className="agent-grid">
      {agents.map((agent) => (
        <Link
          key={agent.id}
          to="/painel"
          search={{ aba: "agentes", agente: agent.id }}
          className="agent-card"
        >
          <CardContent className="agent-art">
            <AgentPortrait look={agent.appearance} video={agent.name === "VSL"} large />
          </CardContent>
          <CardHeader className="agent-caption">
            <h2>{agent.name}</h2>
            <Badge>{agent.paused ? "Em pausa" : rhythmNames[agent.rhythm]}</Badge>
          </CardHeader>
          <p>{agent.task}</p>
          <span className="agent-open">
            Abrir agente <ArrowRight />
          </span>
        </Link>
      ))}
    </div>
  );
}

export function AgentsPage({ account }: { account: PanelData }) {
  const { agente, modelo } = useSearch({ from: "/painel" });
  const active = account.agents.find((agent) => agent.id === agente);
  if (active !== undefined) {
    return <AgentDetail key={active.id + active.rhythm + active.time} agent={active} />;
  }

  const canCreate = account.agents.length < MAX_AGENTS;

  const preset = presets.find((item) => item.name === modelo);
  if (canCreate && preset !== undefined) {
    return <Launcher key={preset.name} preset={preset} />;
  }

  return (
    <div className="agent-stack">
      <div className="agent-head">
        <p>
          {account.agents.length === 0
            ? "Crie seu primeiro agente ou escolha um modelo."
            : "Escolha um agente para editar ou executar uma tarefa."}
        </p>
        {canCreate && (
          <Editor initial={blank}>
            <Button size="agent" variant="primary" type="button">
              <Plus /> Criar do zero
            </Button>
          </Editor>
        )}
      </div>
      {account.agents.length > 0 && <Personal agents={account.agents} />}
      {canCreate ? <Templates /> : <p>Você atingiu o limite de {MAX_AGENTS} agentes.</p>}
    </div>
  );
}
