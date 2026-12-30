import { type ReactNode, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { ChatBubble, ChevronRight, Clock, Search, Settings, X } from "../glyphs";
import { formatDate } from "../panel/model";
import { Composer, Introduction } from "../panel/stage";
import { manageAgent } from "./actions";
import { Editor } from "./editor";
import { type Profile, type Result, rhythmNames } from "./model";
import { useAgentAction } from "./use-action";

function useResults(id: string, version: number) {
  const [results, setResults] = useState<Result[]>();
  const [error, setError] = useState("");
  const [available, setAvailable] = useState<number>();
  const [next, setNext] = useState<string | null>();
  useEffect(() => {
    let alive = true;
    let timeout: number;

    async function refresh() {
      const reply = await manageAgent({ data: { action: "history", id } });
      if (!alive) {
        return;
      }

      if (!reply.ok) {
        setError(reply.error);

        return;
      }

      setResults(reply.results);
      setAvailable(reply.available);
      setNext(reply.nextAt);
      setError("");
    }

    function poll() {
      refresh()
        .catch(() => {
          if (alive) {
            setError("Não foi possível atualizar o histórico.");
          }
        })
        .finally(() => {
          if (alive) {
            timeout = window.setTimeout(poll, 15000);
          }
        });
    }

    poll();

    return () => {
      alive = false;
      window.clearTimeout(timeout);
    };
  }, [id, version]);

  return { results, error, next, available };
}

function Timeline({ results, error }: { results: Result[] | undefined; error: string }) {
  return (
    <section className="agent-section">
      <h2>Últimas execuções</h2>
      {error !== "" && (
        <p className="ag-error" role="alert">
          {error}
        </p>
      )}
      {results === undefined && error === "" && <p>Carregando histórico…</p>}
      {results?.length === 0 && (
        <p className="agent-empty">Os resultados vão aparecer aqui após a primeira execução.</p>
      )}
      {results?.map((item, index) => (
        <Collapsible className="ag-result" key={item.id} defaultOpen={index === 0}>
          <CollapsibleTrigger type="button">
            <ChevronRight />
            {formatDate(item.started, true)} · {item.scheduled ? "Agendada" : "Manual"}{" "}
            {item.status === "failed" && "· Falhou"}
            {item.status === "running" && "· Em andamento"}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p>{item.prompt}</p>
            <div>{item.output}</div>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </section>
  );
}

function Remove({ agent }: { agent: Profile }) {
  const { send, pending, error } = useAgentAction();

  return (
    <Dialog>
      <DialogTrigger className="ag-delete">Excluir agente</DialogTrigger>

      <DialogContent className="panel-dialog session-details ag-confirm">
        <DialogTitle>Excluir {agent.name}?</DialogTitle>
        <DialogDescription>
          A rotina e todo o histórico serão apagados. Essa ação é permanente.
        </DialogDescription>
        {error !== "" && <p role="alert">{error}</p>}
        <div className="agent-row">
          <DialogClose className="ag-btn">Cancelar</DialogClose>
          <Button
            size="agent"
            variant="destructive"
            type="button"
            disabled={pending}
            onClick={() => send({ action: "remove", id: agent.id })}
          >
            Excluir definitivamente
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type ProfileProps = {
  agent: Profile;
  next: string | null;
  changed: () => void;
};

function ProfileCard({ agent, next, changed }: ProfileProps) {
  const { send, pending, error } = useAgentAction();

  return (
    <Dialog>
      <DialogTrigger>
        <Settings /> Gerenciar
      </DialogTrigger>
      <DialogContent className="panel-dialog ag-dialog">
        <div className="agent-head">
          <DialogTitle>{agent.name}</DialogTitle>
          <DialogClose className="icon-action" aria-label="Fechar">
            <X />
          </DialogClose>
        </div>
        <DialogDescription>{agent.task}</DialogDescription>
        <div className="ag-profile">
          <p>
            {rhythmNames[agent.rhythm]}
            {agent.paused && " · Em pausa"}
          </p>
          {next !== null && !agent.paused && (
            <p>Próxima execução em {formatDate(next, true)} (Brasília)</p>
          )}
          <div className="agent-row">
            <Editor initial={agent} id={agent.id}>
              <Button type="button" size="agent">
                Editar agente
              </Button>
            </Editor>
            {agent.rhythm !== "manual" && (
              <Button
                size="agent"
                type="button"
                disabled={pending}
                onClick={() =>
                  send({ action: "pause", id: agent.id, paused: !agent.paused }, changed)
                }
              >
                {agent.paused ? "Retomar rotina" : "Pausar rotina"}
              </Button>
            )}
            <Remove agent={agent} />
          </div>
          {error !== "" && (
            <p className="ag-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function quotaMessage(available: number | undefined) {
  if (available === undefined) {
    return "Consultando cota diária…";
  }

  if (available === 0) {
    return "Limite diário atingido. A cota é renovada à meia-noite de Brasília.";
  }

  return available === 1
    ? "1 execução disponível hoje."
    : `${available} execuções disponíveis hoje.`;
}

function taskSuggestions(agent: Profile, previous: Result | undefined) {
  return [
    {
      icon: <ChatBubble />,
      label: "Usar tarefa padrão",
      description: agent.task,
      text: agent.task,
    },
    previous !== undefined
      ? {
          icon: <Clock />,
          label: "Repetir última tarefa",
          description: previous.prompt,
          text: previous.prompt,
        }
      : {
          icon: <Search />,
          label: "Definir uma nova tarefa",
          description: "Escreva um pedido só para esta execução.",
          text: "Objetivo: \nResultado esperado: ",
        },
  ];
}

type RunProps = {
  agent: Profile;
  children: ReactNode;
  history: boolean;
  previous: Result | undefined;
  available: number | undefined;
  historyError: string;
  done: () => void;
};

function RunTask({ agent, history, previous, available, historyError, done, children }: RunProps) {
  const [message, setMessage] = useState("");
  const { send, pending, error } = useAgentAction();
  const busy = pending || previous?.status === "running";
  const warning = history ? "" : historyError;

  return (
    <Composer
      draft={message}
      change={setMessage}
      limit={2400}
      label="Tarefa avulsa"
      action={busy ? "Executando…" : "Executar agora"}
      locked={pending}
      disabled={busy || available === 0}
      placeholder="Escreva uma tarefa ou envie a padrão"
      note={
        <>
          <span className="task-quota">
            {busy ? "Executando tarefa…" : quotaMessage(available)}
          </span>
          <Editor initial={agent} id={agent.id}>
            <Button type="button">Editar agente</Button>
          </Editor>
          {children}
        </>
      }
      suggestions={history ? undefined : taskSuggestions(agent, previous)}
      error={error !== "" ? error : warning}
      submit={() =>
        send({ action: "run", id: agent.id, message }, () => {
          setMessage("");
          done();
        })
      }
    />
  );
}

export function AgentDetail({ agent }: { agent: Profile }) {
  const [version, setVersion] = useState(0);
  const [history, setHistory] = useState(false);
  const refresh = () => setVersion((current) => current + 1);
  const { results, error: historyError, next, available } = useResults(agent.id, version);

  return (
    <div className="stage">
      {history ? (
        <div className="stage-history">
          <Timeline results={results} error={historyError} />
        </div>
      ) : (
        <Introduction
          look={agent.appearance}
          video={agent.name === "VSL"}
          title={`Olá, sou ${agent.name}.`}
          subtitle="Vamos começar?"
        >
          Use a tarefa padrão ou escreva um pedido para esta execução.
        </Introduction>
      )}
      <RunTask
        agent={agent}
        history={history}
        previous={results?.[0]}
        available={available}
        historyError={historyError}
        done={() => {
          setHistory(true);
          refresh();
        }}
      >
        <Button type="button" aria-pressed={history} onClick={() => setHistory(!history)}>
          <Clock />
          {history ? "Voltar" : "Histórico"}
        </Button>
        <ProfileCard
          key={agent.nextAt}
          agent={agent}
          next={next === undefined ? agent.nextAt : next}
          changed={refresh}
        />
      </RunTask>
    </div>
  );
}
