import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { Edit, Pause, Play, Trash } from "../../icons/actions";
import type { Profile } from "../model";
import { AgentPortrait } from "../portrait";
import { RemoveAgent } from "../remove";
import { describeSlot } from "../schedule";
import { useAgentAction } from "../use-action";

function moodOf({ paused, failed }: Profile) {
  if (paused) {
    return "paused";
  }

  return failed ? "failed" : undefined;
}

function Moment({ agent, now }: { agent: Profile; now: string }) {
  if (agent.paused) {
    return <p>Em pausa</p>;
  }

  if (agent.nextAt === null) {
    return <p>Sob demanda</p>;
  }

  return (
    <p>
      <span className="visually-hidden">Próxima execução: </span>
      {describeSlot(agent.nextAt, now)}
    </p>
  );
}

function PauseButton({ agent, paused: changed }: { agent: Profile; paused: () => void }) {
  const { id, name, paused } = agent;
  const { send, pending, error } = useAgentAction();
  const label = paused ? "Retomar rotina" : "Pausar rotina";
  const Icon = paused ? Play : Pause;

  return (
    <>
      <Button
        type="button"
        size="icon"
        aria-label={`${label} de ${name}`}
        title={label}
        disabled={pending}
        onClick={() =>
          send({ action: "pause", id, paused: !paused }, () => {
            changed();
            toast(paused ? `Rotina de ${name} retomada.` : `Rotina de ${name} em pausa.`);
          })
        }
      >
        <Icon />
      </Button>
      {error !== "" && (
        <p className="agent-tile-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

type Props = { agent: Profile; now: string; removed: () => void; paused: () => void };

export function AgentTile({ agent, now, removed, paused }: Props) {
  const { id, name, appearance, task } = agent;

  return (
    <li className="agent-tile">
      <div className="agent-tile-top">
        <AgentPortrait look={appearance} video={name === "VSL"} large mood={moodOf(agent)} />
        <div>
          <h2>
            <Link id={`agent-${id}`} to="/painel" search={{ aba: "agentes", agente: id }}>
              {name}
            </Link>
          </h2>
          <Moment agent={agent} now={now} />
          {agent.failed && <p className="agent-tile-failed">A última vez falhou</p>}
        </div>
      </div>
      <p className="agent-tile-task">{task}</p>
      <div className="agent-tile-actions">
        <span className="ag-btn" aria-hidden="true">
          Abrir
        </span>
        <Link
          to="/painel"
          search={{ aba: "agentes", agente: id, editar: true }}
          state={{ openedEditor: true }}
          className="icon-action"
          aria-label={`Editar ${name}`}
          title="Editar"
        >
          <Edit />
        </Link>
        {agent.days.length > 0 && <PauseButton agent={agent} paused={paused} />}
        <RemoveAgent agent={agent} removed={removed}>
          <Button type="button" size="icon" aria-label={`Excluir ${name}`} title="Excluir">
            <Trash />
          </Button>
        </RemoveAgent>
      </div>
    </li>
  );
}
