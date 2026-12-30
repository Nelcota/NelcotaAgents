import { z } from "zod";

import { directoryQuery, isReport, reportQuery, reportSections } from "../admin/model";
import { routines } from "../agents/home/order";
import { presets } from "../agents/presets";
import type { readPanel } from "../auth/server/panel.server";
import { Bot, Chart, ChatBubble, Dashboard, Runs, Settings } from "../icons/navigation";
import { KeyRound, MonitorSmartphone, ShieldCheck, Users } from "../icons/people";

export type PanelData = NonNullable<Awaited<ReturnType<typeof readPanel>>>;
export const accountSections = ["configuracoes", "seguranca", "sessoes"] as const;
export type AccountSection = (typeof accountSections)[number];
const workspaceSections = [
  "inicio",
  "agentes",
  "assistente",
  "usuarios",
  ...reportSections,
] as const;
export const menuSections = [...workspaceSections, "configuracoes"] as const;
export type MenuSection = (typeof menuSections)[number];
const sections = [...workspaceSections, ...accountSections] as const;
export type Section = (typeof sections)[number];

export function isAccountSection(section?: Section): section is AccountSection {
  return accountSections.some((key) => key === section);
}

export function adminOnly(section?: Section) {
  return section === "usuarios" || section === "assistente" || isReport(section);
}

export const panelSearch = z.object({
  modelo: z
    .enum(presets.map((item) => item.name))
    .optional()
    .catch(undefined),
  agente: z.uuid().optional().catch(undefined),
  editar: z.literal(true).optional().catch(undefined),
  criar: z
    .enum(["zero", ...presets.map((item) => item.name)])
    .optional()
    .catch(undefined),
  rotina: z.enum(routines).optional().catch(undefined),
  aba: z.enum(sections).optional().catch(undefined),
  conta: z.enum(accountSections).optional().catch(undefined),
  filtro: z.enum(["atual", "outras"]).optional().catch(undefined),
  busca: directoryQuery.shape.busca.catch(undefined),
  pagina: directoryQuery.shape.pagina.catch(undefined),
  situacao: directoryQuery.shape.situacao.catch(undefined),
  periodo: reportQuery.shape.periodo.optional().catch(undefined),
  resultado: reportQuery.shape.resultado.catch(undefined),
  origem: reportQuery.shape.origem.catch(undefined),
  evento: reportQuery.shape.evento.catch(undefined),
});

export const pages = {
  admin: {
    label: "Painel admin",
    icon: Chart,
    keywords: "métricas administração consumo cotas indicadores relatórios",
  },
  execucoes: { label: "Execuções", icon: Runs, keywords: "histórico falhas agendadas desempenho" },
  auditoria: {
    label: "Auditoria",
    icon: ShieldCheck,
    keywords: "histórico bloqueios ações administrativas",
  },
  inicio: { label: "Visão geral", icon: Dashboard, keywords: "início painel" },
  agentes: {
    label: "Meus agentes",
    icon: Bot,
    keywords: "flor flores mascotes robôs rotinas automações deepseek ia",
  },
  assistente: {
    label: "Assistente",
    icon: ChatBubble,
    keywords: "deepseek chat ia conversa inteligência artificial",
  },
  usuarios: {
    label: "Usuários",
    icon: Users,
    keywords: "usuarios contas bloquear desbloquear email",
  },
  sessoes: { label: "Sessões", icon: MonitorSmartphone, keywords: "dispositivos acessos encerrar" },
  configuracoes: {
    label: "Configurações",
    icon: Settings,
    keywords: "editar perfil nome e-mail menu",
  },
  seguranca: { label: "Segurança", icon: KeyRound, keywords: "alterar senha" },
};

type PanelSearch = z.infer<typeof panelSearch>;

declare module "@tanstack/react-router" {
  interface HistoryState {
    openedSettings?: boolean;
    // The page that opened the editor is one step back in the history.
    openedEditor?: boolean;
    // What the person already wrote for a new agent.
    draftTask?: string;
  }
}

// Old bookmarks used the page parameter for account settings.
export function accountSearch(search: PanelSearch, conta?: AccountSection): PanelSearch {
  const aba = isAccountSection(search.aba) ? undefined : search.aba;
  const filtro = conta === "sessoes" ? search.filtro : undefined;

  return { ...search, aba, conta, filtro };
}

export function panelTarget(section: Section) {
  if (isAccountSection(section)) {
    return {
      to: "/painel",
      search: (search: PanelSearch) => accountSearch(search, section),
      resetScroll: false,
      state: { openedSettings: true },
    } as const;
  }

  return { to: "/painel", search: section === "inicio" ? {} : { aba: section } } as const;
}

export function displayName({ name, email }: Pick<PanelData, "name" | "email">) {
  if (name !== email) {
    return name;
  }

  const local = email.split("@")[0] ?? "";
  const words = local
    .split(/[._+-]/)
    .filter(Boolean)
    .slice(0, 2);

  if (words.length === 0) {
    return "Minha conta";
  }

  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function formatDate(value: string, time = false) {
  const options: Intl.DateTimeFormatOptions = time
    ? { dateStyle: "short", timeStyle: "short" }
    : { dateStyle: "long" };

  return new Date(value).toLocaleString("pt-BR", { ...options, timeZone: "America/Sao_Paulo" });
}
