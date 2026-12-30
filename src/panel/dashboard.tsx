import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

import { TalkOverview } from "../agents/chat/overview";
import { MAX_AGENTS } from "../agents/model";
import { ArrowRight, ArrowUpRight, Settings } from "../icons/navigation";
import { Laptop, Smartphone } from "../icons/people";
import { ActivityChart } from "./illustrations";
import { displayName, formatDate, type PanelData, panelTarget } from "./model";
import { SessionDetails } from "./session-details";

type Props = { account: PanelData };

function Metrics({ account: { agents, sessions, userCount } }: Props) {
  const scheduled = agents.filter((agent) => agent.days.length > 0 && !agent.paused);
  const metrics = [
    { label: "Meus agentes", value: agents.length, target: "agentes" },
    { label: "Rotinas ativas", value: scheduled.length, target: "agentes" },
    { label: "Sessões ativas", value: sessions.length, target: "sessoes" },
    userCount === null
      ? {
          label: "Sob demanda",
          value: agents.filter((agent) => agent.days.length === 0).length,
          target: "agentes" as const,
        }
      : { label: "Usuários", value: userCount, target: "usuarios" as const },
  ] as const;

  return (
    <section className="metrics" aria-label="Resumo da conta">
      {metrics.map(({ label, value, target }) => (
        <Link
          key={label}
          className="metric"
          {...panelTarget(target)}
          aria-haspopup={target === "sessoes" ? "dialog" : undefined}
        >
          <strong>{value.toLocaleString("pt-BR")}</strong>
          <span>
            {label} <ArrowUpRight />
          </span>
        </Link>
      ))}
    </section>
  );
}

function CurrentSession({ account }: Props) {
  const current = account.sessions[0];
  if (current === undefined) {
    return null;
  }

  const Device = /Android|iOS|iPadOS/.test(current.device) ? Smartphone : Laptop;

  return (
    <section className="current-device" aria-label="Sessão atual">
      <Device />
      <div>
        <strong>
          {current.browser} · {current.device}
        </strong>
        <p>Sessão atual desde {formatDate(current.started, true)} (Brasília)</p>
      </div>
      <SessionDetails session={current}>
        <Button type="button" className="panel-secondary">
          Ver detalhes
        </Button>
      </SessionDetails>
      <Link {...panelTarget("sessoes")} aria-haspopup="dialog">
        Gerenciar sessões <ArrowRight />
      </Link>
    </section>
  );
}

export function Overview({ account }: Props) {
  const [first] = displayName(account).split(/\s+/);
  if (account.agents.length < MAX_AGENTS) {
    return <TalkOverview firstName={first ?? displayName(account)} agents={account.agents} />;
  }

  const today = new Date(account.asOf).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });

  return (
    <div className="dashboard">
      <header className="welcome">
        <h2>Olá, {first}</h2>
        <p>{today}</p>
      </header>

      <div className="overview-heading">
        <h2>Sua conta</h2>
        <Link {...panelTarget("configuracoes")} aria-haspopup="dialog">
          <Settings /> Configurações
        </Link>
      </div>
      <div className="overview-data">
        <Metrics account={account} />
        <ActivityChart account={account} />
      </div>
      <CurrentSession account={account} />
    </div>
  );
}
