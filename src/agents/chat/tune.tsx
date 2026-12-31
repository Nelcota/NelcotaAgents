import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { X } from "../../icons/navigation";
import { formatDate } from "../../panel/model";
import { manageAgent } from "../actions";
import type { Profile, Result } from "../model";
import { AgentPortrait } from "../portrait";
import { RemoveAgent } from "../remove";
import { describeDays } from "../schedule";
import { useAgentAction } from "../use-action";

function useHistory(id: string) {
  const [results, setResults] = useState<Result[]>();
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    manageAgent({ data: { action: "history", id } })
      .then((reply) => {
        if (alive) {
          setResults(reply.ok ? reply.results : undefined);
          setError(reply.ok ? "" : reply.error);
        }
      })
      .catch(() => {
        if (alive) {
          setError("Não foi possível carregar o histórico.");
        }
      });

    return () => {
      alive = false;
    };
  }, [id]);

  return { results, error };
}

function stateOf({ scheduled, status }: Result) {
  const origin = scheduled ? "Rotina" : "Conversa";
  if (status === "done") {
    return origin;
  }

  return `${origin} · ${status === "failed" ? "Falhou" : "Em andamento"}`;
}

function Runs({ id }: { id: string }) {
  const { results, error } = useHistory(id);
  if (error !== "") {
    return (
      <p className="ag-error" role="alert">
        {error}
      </p>
    );
  }

  if (results === undefined) {
    return <p>Carregando histórico…</p>;
  }

  if (results.length === 0) {
    return <p>As respostas e as rotinas vão aparecer aqui.</p>;
  }

  return (
    <ul className="talk-runs">
      {results.map((item) => (
        <li key={item.id}>
          <details>
            <summary>
              <span>{item.prompt}</span>
              <small>
                {formatDate(item.started, true)} · {stateOf(item)}
              </small>
            </summary>
            <p>{item.output}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}

function RoutineRow({ agent }: { agent: Profile }) {
  const { send, pending, error } = useAgentAction();
  const next = agent.paused || agent.nextAt === null ? undefined : formatDate(agent.nextAt, true);

  return (
    <div className="talk-routine">
      <strong>Rotina</strong>
      <span>
        {describeDays(agent.days)}
        {agent.paused && ", em pausa"}
        {next !== undefined && `. Próxima em ${next}`}
      </span>
      {agent.days.length > 0 && (
        <Button
          type="button"
          className="text-link"
          disabled={pending}
          onClick={() => send({ action: "pause", id: agent.id, paused: !agent.paused })}
        >
          {agent.paused ? "Retomar" : "Pausar"}
        </Button>
      )}
      {error !== "" && <p role="alert">{error}</p>}
    </div>
  );
}

function PastRuns({ agent }: { agent: Profile }) {
  return (
    <Dialog>
      <DialogTrigger>
        <strong>Histórico</strong>
        <span>Conversas anteriores e rotinas</span>
      </DialogTrigger>
      <DialogContent className="panel-dialog ag-dialog">
        <div className="agent-head">
          <DialogTitle>Histórico</DialogTitle>
          <DialogClose className="icon-action" aria-label="Fechar">
            <X />
          </DialogClose>
        </div>
        <DialogDescription>As 20 respostas mais recentes de {agent.name}.</DialogDescription>
        <Runs id={agent.id} />
      </DialogContent>
    </Dialog>
  );
}

export function Tune({ agent, close }: { agent: Profile; close: () => void }) {
  const navigate = useNavigate();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  const escape = useEffectEvent((event: KeyboardEvent) => {
    // A dialog opened from here closes first.
    if (event.key === "Escape" && !event.defaultPrevented) {
      close();
    }
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => escape(event);
    window.addEventListener("keydown", listen);

    return () => window.removeEventListener("keydown", listen);
  }, []);

  function leave() {
    navigate({ to: "/painel", search: { aba: "agentes" }, replace: true }).catch(() =>
      window.location.assign("/painel?aba=agentes"),
    );
  }

  return (
    <aside className="talk-tune" aria-label="Personalizar">
      <header>
        <h2>Personalizar</h2>
        <Button ref={first} type="button" size="icon" aria-label="Fechar" onClick={close}>
          <X />
        </Button>
      </header>
      <AgentPortrait look={agent.appearance} large />
      <Link
        to="/painel"
        search={{ aba: "agentes", agente: agent.id, editar: true }}
        state={{ openedEditor: true }}
      >
        <strong>Editar agente</strong>
        <span>Aparência, nome, jeito de responder e rotina</span>
      </Link>
      <RoutineRow agent={agent} />
      <PastRuns agent={agent} />
      <RemoveAgent agent={agent} removed={leave}>
        <Button type="button">
          <strong>Excluir agente</strong>
        </Button>
      </RemoveAgent>
    </aside>
  );
}
