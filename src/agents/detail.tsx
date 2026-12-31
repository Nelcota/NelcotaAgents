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

import { Edit, Repeat } from "../icons/actions";
import { ChevronLeft, ChevronRight, Settings, X } from "../icons/navigation";
import { History } from "../icons/status";
import { Spark } from "../icons/work";
import { formatDate } from "../panel/model";
import { Composer, Introduction } from "../panel/stage";
import { manageAgent } from "./actions";
import { followRun, lines, type Mood, moodOf, type Started } from "./cast/mood";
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

function ResultItem({ item, open }: { item: Result; open: boolean }) {
  return (
    <Collapsible className="ag-result" defaultOpen={open}>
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
  );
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
        <ResultItem key={item.id} item={item} open={index === 0} />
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
      icon: <Spark />,
      label: "Usar tarefa padrão",
      description: agent.task,
      text: agent.task,
    },
    previous !== undefined
      ? {
          icon: <Repeat />,
          label: "Repetir última tarefa",
          description: previous.prompt,
          text: previous.prompt,
        }
      : {
          icon: <Edit />,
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
  run: ReturnType<typeof useRun>;
};

function RunTask({ agent, history, previous, available, historyError, run, children }: RunProps) {
  const { message, write, speak, start, pending, busy, error } = run;
  const warning = history ? "" : historyError;

  return (
    <Composer
      draft={message}
      change={write}
      limit={2400}
      speaking={speak}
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
      submit={start}
    />
  );
}

function useRun(agent: Profile, results: Result[] | undefined, done: () => void) {
  const [message, setMessage] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [started, setStarted] = useState<Started>();
  const { send, pending, error } = useAgentAction();
  const latest = results?.[0];
  const { outcome, reaction, waiting } = followRun(started, results);
  const busy = pending || latest?.status === "running";

  // A reaction plays once. Moving on keeps the result without repeating it.
  function hear() {
    setStarted((run) => (run === undefined ? undefined : { ...run, heard: true }));
  }

  function write(text: string) {
    setMessage(text);
    if (text !== "") {
      hear();
    }
  }

  function speak(on: boolean) {
    setSpeaking(on);
    hear();
  }

  function start() {
    setStarted(undefined);
    send({ action: "run", id: agent.id, message }, (id) => {
      setStarted(id === undefined ? undefined : { id, heard: false });
      setMessage("");
      done();
    });
  }

  return {
    hear,
    message,
    speaking,
    speak,
    write,
    start,
    pending,
    busy,
    error,
    outcome,
    reaction,
    waiting: waiting && error === "",
  };
}

function Greeting({
  agent,
  mood,
  outcome,
}: {
  agent: Profile;
  mood: Mood;
  outcome: Result | undefined;
}) {
  const [title, subtitle] = lines[mood] ?? [`Olá, sou ${agent.name}.`, "Vamos começar?"];
  const introduction = (
    <Introduction
      look={agent.appearance}
      video={agent.name === "VSL"}
      mood={mood}
      title={title}
      subtitle={subtitle}
    >
      {lines[mood] === undefined
        ? "Use a tarefa padrão ou escreva um pedido para esta execução."
        : undefined}
    </Introduction>
  );

  if (outcome === undefined) {
    return introduction;
  }

  return (
    <div className="stage-history stage-outcome">
      {introduction}
      <ResultItem key={outcome.id} item={outcome} open />
    </div>
  );
}

function HistoryToggle({ open, toggle }: { open: boolean; toggle: () => void }) {
  const Icon = open ? ChevronLeft : History;

  return (
    <Button type="button" aria-pressed={open} onClick={toggle}>
      <Icon />
      {open ? "Voltar" : "Histórico"}
    </Button>
  );
}

export function AgentDetail({ agent }: { agent: Profile }) {
  const [version, setVersion] = useState(0);
  const [history, setHistory] = useState(false);
  const refresh = () => setVersion((current) => current + 1);
  const { results, error: historyError, next, available } = useResults(agent.id, version);
  const run = useRun(agent, results, () => {
    setHistory(false);
    refresh();
  });
  const mood = moodOf({
    busy: run.busy || (run.waiting && historyError === ""),
    draft: run.message,
    speaking: run.speaking,
    outcome: run.reaction,
    refused: run.error !== "",
    available,
    paused: agent.paused,
  });

  return (
    <div className="stage">
      <output className="visually-hidden">{run.reaction !== undefined && lines[mood]?.[0]}</output>
      {history ? (
        <div className="stage-history">
          <Timeline results={results} error={historyError} />
        </div>
      ) : (
        <Greeting agent={agent} mood={mood} outcome={run.outcome} />
      )}
      <RunTask
        agent={agent}
        history={history || run.outcome !== undefined}
        previous={results?.[0]}
        available={available}
        historyError={historyError}
        run={run}
      >
        <HistoryToggle
          open={history}
          toggle={() => {
            run.hear();
            setHistory(!history);
          }}
        />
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
