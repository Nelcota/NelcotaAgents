import { Link, useSearch } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Avatar as AvatarRoot, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";

import { MAX_AGENTS, type Profile } from "../agents/model";
import { AgentPortrait } from "../agents/portrait";
import { type Preset, presets } from "../agents/presets";
import { describeDays } from "../agents/schedule";
import { client } from "../auth/client";
import { Bot, Bots, ChevronRight, Home, LogOut, Menu, PanelToggle, X } from "../icons/navigation";
import { KeyRound } from "../icons/people";
import { Finder } from "./finder";
import {
  displayName,
  type MenuSection,
  pages,
  type PanelData,
  panelTarget,
  type Section,
} from "./model";

type NavProps = { section: Section; account: PanelData };

export function Avatar({ account }: { account: Pick<PanelData, "name" | "email"> }) {
  const initials = displayName(account)
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

  return (
    <AvatarRoot className="account-avatar" aria-hidden="true">
      <AvatarFallback>{initials}</AvatarFallback>
    </AvatarRoot>
  );
}

function AccountRow({ account }: Pick<NavProps, "account">) {
  const [state, setState] = useState<"ready" | "pending" | "error">("ready");

  async function signOut() {
    setState("pending");
    try {
      const result = await client.signOut({ fetchOptions: { signal: AbortSignal.timeout(15000) } });
      if (result.error !== null) {
        setState("error");

        return;
      }

      window.location.replace("/");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="nav-account">
      {state === "error" && <p role="alert">Não foi possível sair. Tente de novo.</p>}
      <div className="nav-band">
        <Link
          {...panelTarget("configuracoes")}
          aria-haspopup="dialog"
          className="identity"
          aria-label="Editar perfil"
          title={`${displayName(account)} · ${account.email}`}
        >
          <Avatar account={account} />
          <span className="nav-label">
            <strong>{displayName(account)}</strong>
            <span>{account.email}</span>
          </span>
        </Link>
        <Button
          type="button"
          size="icon"
          className="sign-out"
          aria-label="Sair da conta"
          title="Sair da conta"
          disabled={state === "pending"}
          onClick={() => {
            signOut().catch(() => setState("error"));
          }}
        >
          <LogOut />
        </Button>
      </div>
    </div>
  );
}

type Shortcut = Profile | Preset;

function shortcutDescription(item: Shortcut) {
  if ("role" in item) {
    return item.role;
  }

  return item.paused ? "Em pausa" : describeDays(item.days);
}

function AgentLinks({ items }: { items: readonly Shortcut[] }) {
  return items.map((item) => {
    const { appearance, name } = item;
    const personal = "id" in item;
    const target = personal ? { agente: item.id } : { modelo: item.name };
    const detail = shortcutDescription(item);
    const style: CSSProperties & { "--fur": string } = { "--fur": appearance.fur };

    return (
      <Link
        key={personal ? item.id : name}
        to="/painel"
        search={{ aba: "agentes", ...target }}
        className="shortcut"
        style={style}
        title={name}
        aria-label={personal ? name : `Modelo ${name}`}
      >
        <AgentPortrait look={appearance} video={name === "VSL"} />
        <span className="nav-label">
          <strong>{name}</strong>
          <span>{detail}</span>
        </span>
      </Link>
    );
  });
}

function AgentGroup({
  items,
  title,
  icon: Icon,
  expanded = true,
}: {
  items: readonly Shortcut[];
  title: string;
  icon: typeof Bot;
  expanded?: boolean;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <Collapsible defaultOpen={expanded}>
      <CollapsibleTrigger className="nav-item">
        <Icon />
        <span className="nav-label">{title}</span>
        <ChevronRight />
      </CollapsibleTrigger>
      <CollapsibleContent className="agent-branch">
        <AgentLinks items={items} />
      </CollapsibleContent>
    </Collapsible>
  );
}

function AdminLinks({ page }: { page: (key: MenuSection) => React.ReactNode }) {
  return (
    <div className="nav-group">
      <h2>Administração</h2>
      {page("admin")}
      {page("usuarios")}
      {page("execucoes")}
      {page("auditoria")}
    </div>
  );
}

function PageLinks({ account, section }: NavProps) {
  const { agente, criar, modelo } = useSearch({ from: "/painel" });
  const inside = agente !== undefined || criar !== undefined || modelo !== undefined;

  function page(key: MenuSection) {
    const { label, icon: Icon } = pages[key];
    const current = section === key && (key !== "agentes" || !inside);

    return (
      <Link
        {...panelTarget(key)}
        aria-haspopup={key === "configuracoes" ? "dialog" : undefined}
        className="nav-item"
        title={label}
        activeOptions={{ exact: true, includeSearch: true }}
        aria-current={current ? "page" : undefined}
        aria-label={label}
      >
        <Icon />
        <span className="nav-label">{label}</span>
      </Link>
    );
  }

  return (
    <nav aria-label="Principal" className="nav-pages">
      {page("inicio")}
      {page("agentes")}
      {account.isAdmin && page("assistente")}
      <div className="nav-group">
        <h2>Área de trabalho</h2>
        <AgentGroup
          key={`agents-${agente ?? modelo ?? "all"}`}
          expanded={modelo === undefined}
          title="Meus atalhos"
          icon={Bot}
          items={account.agents}
        />
        {account.agents.length < MAX_AGENTS && (
          <AgentGroup
            key={`models-${modelo ?? "all"}`}
            expanded={modelo !== undefined || account.agents.length === 0}
            title="Modelos de agentes"
            icon={Bots}
            items={presets}
          />
        )}
      </div>
      {account.isAdmin && <AdminLinks page={page} />}
      <div className="nav-group">
        <h2>Conta</h2>
        <Link {...panelTarget("seguranca")} className="nav-item" aria-haspopup="dialog">
          <KeyRound /> Segurança
        </Link>
        {page("configuracoes")}
      </div>
    </nav>
  );
}

function Brand() {
  return (
    <div className="workspace-brand">
      <span className="workspace-mark" aria-hidden="true" />
      <span className="nav-label">Nelcota Agents</span>
    </div>
  );
}

// Closing from the keyboard must not leave the focus inside the hidden menu.
function useFocusReturn(open: boolean) {
  const toggle = useRef<HTMLButtonElement>(null);
  const pagesPanel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open && pagesPanel.current?.contains(document.activeElement) === true) {
      toggle.current?.focus();
    }
  }, [open]);

  return { toggle, pagesPanel };
}

export function Sidebar({ account, section }: NavProps) {
  const { open, state, isMobile, toggleSidebar } = useSidebar();
  const { modelo } = useSearch({ from: "/painel" });
  const showModels =
    account.agents.length < MAX_AGENTS && (account.agents.length === 0 || modelo !== undefined);
  const { toggle, pagesPanel } = useFocusReturn(open);
  const label = open ? "Recolher menu" : "Expandir menu";

  return (
    <aside className="sidebar" data-state={state}>
      <Drawer account={account} section={section} />
      <div className="rail">
        <Button
          ref={toggle}
          type="button"
          size="icon"
          className="toggle-nav"
          aria-label={label}
          title={label}
          aria-expanded={open}
          aria-controls="panel-pages"
          aria-keyshortcuts="Control+b Meta+b"
          onClick={toggleSidebar}
        >
          <PanelToggle />
        </Button>
        {!isMobile && (
          <nav className="rail-agents" aria-label="Atalhos de agentes">
            <AgentLinks items={showModels ? presets : account.agents} />
          </nav>
        )}
        <Finder isAdmin={account.isAdmin} />
        <Popover>
          <PopoverTrigger
            className="icon-action"
            title={displayName(account)}
            aria-label="Minha conta"
          >
            <Avatar account={account} />
          </PopoverTrigger>
          <PopoverContent
            side="right"
            align="end"
            className="panel-dialog rail-account"
            aria-label="Minha conta"
          >
            <AccountRow account={account} />
          </PopoverContent>
        </Popover>
      </div>
      <div id="panel-pages" ref={pagesPanel} inert={!open}>
        <Brand />
        <PageLinks account={account} section={section} />
      </div>
    </aside>
  );
}

function Drawer({ account, section }: NavProps) {
  const navigating = useRef(false);
  const { openMobile: open, setOpenMobile: setOpen } = useSidebar();
  useEffect(() => {
    if (!open) {
      return;
    }

    const media = window.matchMedia("(min-width: 48rem)");
    const close = () => setOpen(false);
    media.addEventListener("change", close);
    window.addEventListener("popstate", close);

    return () => {
      media.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
    };
  }, [open, setOpen]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="icon-action open-nav" aria-label="Abrir menu">
        <Menu />
      </SheetTrigger>

      <SheetContent
        side="left"
        className="panel-dialog sidebar mobile"
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          if (navigating.current) {
            navigating.current = false;
            event.preventDefault();
            document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
          }
        }}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a") !== null) {
            navigating.current = true;
            setOpen(false);
          }
        }}
      >
        <SheetTitle className="visually-hidden">Menu principal</SheetTitle>
        <div className="nav-band">
          <Brand />
          <SheetClose className="icon-action" aria-label="Fechar menu">
            <X />
          </SheetClose>
        </div>
        <PageLinks section={section} account={account} />
        <AccountRow account={account} />
      </SheetContent>
    </Sheet>
  );
}

export function Breadcrumbs({
  section,
  agentName,
}: {
  section: Section;
  agentName: string | undefined;
}) {
  return (
    <Breadcrumb aria-label="Caminho de navegação" className="crumbs">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link
              {...panelTarget("inicio")}
              aria-label="Painel"
              activeProps={{ "aria-current": undefined }}
            >
              <Home />
              <span>Painel</span>
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        {agentName !== undefined && (
          <>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link {...panelTarget("agentes")} activeOptions={{ exact: true }}>
                  {pages.agentes.label}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </>
        )}
        <BreadcrumbItem>
          <BreadcrumbPage title={agentName}>{agentName ?? pages[section].label}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
