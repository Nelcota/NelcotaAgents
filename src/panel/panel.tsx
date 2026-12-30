import { useSearch } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";

import { ReportPage } from "../admin/reports/page";
import { UsersPage } from "../admin/users";
import { AgentsPage } from "../agents/page";
import { Assistant } from "../assistant/assistant";
import { Overview } from "./dashboard";
import { isAccountSection, pages, type PanelData, type Section } from "./model";
import { Breadcrumbs, Sidebar } from "./navigation";
import { SettingsDialog } from "./settings-dialog";

const content = {
  admin: ReportPage,
  execucoes: ReportPage,
  auditoria: ReportPage,
  inicio: Overview,
  agentes: AgentsPage,
  assistente: Assistant,
  usuarios: UsersPage,
};

// The name of what is open inside the agents section, for the title and the path.
function useAgentName({ agents }: PanelData, section: Section) {
  const { agente, criar, modelo } = useSearch({ from: "/painel" });
  if (section !== "agentes") {
    return undefined;
  }

  const created = criar === "zero" ? "Novo agente" : criar;

  return agents.find(({ id }) => id === agente)?.name ?? modelo ?? created;
}

type PanelProps = { account: PanelData; initialCollapsed: boolean; section: Section };

export function Panel({ account, initialCollapsed, section: requested }: PanelProps) {
  const main = useRef<HTMLElement>(null);
  const { agente, conta, criar, editar, modelo } = useSearch({ from: "/painel" });
  const section = isAccountSection(requested) ? "inicio" : requested;
  const active = isAccountSection(requested) ? requested : conta;
  const Page = content[section];
  const agentName = useAgentName(account, section);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (document.querySelector(".settings-dialog") !== null) {
        return;
      }

      main.current?.parentElement?.scrollTo(0, 0);
      // On a touch screen the cursor would open the keyboard over the page.
      const typing = window.matchMedia("(pointer: fine)").matches;
      const start = main.current?.querySelector<HTMLElement>("[data-start]");
      const title = main.current?.querySelector("h1");
      (typing ? (start ?? title) : title)?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [section, agente, criar, editar, modelo]);

  return (
    <SidebarProvider defaultOpen={!initialCollapsed} className="workspace" data-section={section}>
      <title>{`${pages[active ?? section].label} · Nelcota Agents`}</title>
      <Sidebar account={account} section={section} />
      <Breadcrumbs section={section} agentName={agentName} />
      <div className="panel-body" key={[agente ?? modelo ?? criar ?? "panel", editar].join()}>
        <main ref={main} className="panel-main">
          <h1 className="visually-hidden" tabIndex={-1}>
            {agentName ?? pages[section].label}
          </h1>
          <Page account={account} />
        </main>
      </div>
      <SettingsDialog account={account} active={active} />
      <Toaster />
    </SidebarProvider>
  );
}
