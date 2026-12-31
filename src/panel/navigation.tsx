import { Link, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";

import { Home, Menu, PanelToggle, Search, X } from "../icons/navigation";
import { Finder } from "./finder";
import { AccountMenu, AccountRow } from "./menu/account";
import { AgentMenu } from "./menu/agents";
import { type MenuSection, pages, type PanelData, panelTarget, type Section } from "./model";

type NavProps = { section: Section; account: PanelData };
type PageLinkProps = { page: MenuSection; current: boolean; inside?: boolean };

function PageLink({ page, current, inside = false }: PageLinkProps) {
  const { label, icon: Icon } = pages[page];

  return (
    <Link
      {...panelTarget(page)}
      className="nav-item"
      title={label}
      activeOptions={{ exact: true, includeSearch: true }}
      aria-current={current ? "page" : undefined}
      data-inside={inside ? "" : undefined}
    >
      <Icon />
      <span className="nav-label">{label}</span>
    </Link>
  );
}

const adminPages = ["admin", "usuarios", "execucoes", "auditoria"] as const;

function PageLinks({ account, section, search }: NavProps & { search?: () => void }) {
  const { agente, criar, modelo } = useSearch({ from: "/painel" });
  const listed = agente === undefined && criar === undefined && modelo === undefined;

  return (
    <nav aria-label="Principal" className="nav-pages">
      <PageLink page="inicio" current={section === "inicio"} />
      {search !== undefined && (
        <Button
          type="button"
          className="nav-item"
          title="Buscar no painel (Ctrl K)"
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+k Meta+k"
          onClick={search}
        >
          <Search />
          <span className="nav-label">Buscar</span>
        </Button>
      )}
      {account.isAdmin && <PageLink page="assistente" current={section === "assistente"} />}
      <AgentMenu agents={account.agents}>
        {({ inside, folded }) => (
          <PageLink
            page="agentes"
            current={section === "agentes" && (listed || (inside && folded))}
            inside={section === "agentes"}
          />
        )}
      </AgentMenu>
      {account.isAdmin && (
        <div className="nav-group">
          <h2>Administração</h2>
          {adminPages.map((page) => (
            <PageLink key={page} page={page} current={section === page} />
          ))}
        </div>
      )}
    </nav>
  );
}

function Brand() {
  return (
    <span className="workspace-brand">
      <span className="workspace-mark" aria-hidden="true" />
      <span className="nav-label">Nelcota Agents</span>
    </span>
  );
}

function MenuToggle() {
  const { open, toggleSidebar } = useSidebar();
  const label = open ? "Recolher menu" : "Expandir menu";

  return (
    <Button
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
  );
}

export function Sidebar({ account, section }: NavProps) {
  const { state } = useSidebar();
  const [finding, setFinding] = useState(false);

  return (
    <aside className="sidebar" data-state={state}>
      <Drawer account={account} section={section} />
      <Finder isAdmin={account.isAdmin} open={finding} setOpen={setFinding} />
      <div id="panel-pages">
        <div className="nav-top">
          <Brand />
          <MenuToggle />
        </div>
        <PageLinks account={account} section={section} search={() => setFinding(true)} />
        <div className="nav-foot">
          <AccountMenu account={account} />
        </div>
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
          // The choices of "Novo agente" are not links, but they also change the page.
          const target = event.target instanceof Element ? event.target : null;
          if (target?.closest('a, [role="menuitem"]') != null) {
            navigating.current = true;
            setOpen(false);
          }
        }}
      >
        <SheetTitle className="visually-hidden">Menu principal</SheetTitle>
        <div className="nav-top">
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
