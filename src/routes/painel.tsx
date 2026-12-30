import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { directoryQuery, isReport, reportQuery } from "../admin/model";
import { auth, database } from "../auth/server/instance.server";
import { readPanel } from "../auth/server/panel.server";
import { panelSearch } from "../panel/model";
import { Panel } from "../panel/panel";
import { panelStyles } from "../panel/styles";

const loadPanel = createServerFn({ method: "GET" })
  .validator(
    z.strictObject({
      query: z.union([directoryQuery, reportQuery]).nullable(),
      assistant: z.boolean(),
    }),
  )
  .handler(async ({ data: { query, assistant } }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const account = await readPanel(auth, getRequestHeaders(), database, query);

    if (account === null) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- TanStack Start serializes a thrown redirect response.
      throw redirect({ to: "/", replace: true });
    }

    if ((query !== null || assistant) && !account.isAdmin) {
      redirect({ to: "/painel", search: {}, replace: true, throw: true });
    }

    return { account, collapsed: getCookie("nelcota_menu") === "compact" };
  });

export const Route = createFileRoute("/painel")({
  validateSearch: panelSearch,
  loaderDeps: ({
    search: { aba, situacao, busca, pagina, periodo = 7, resultado, origem, evento },
  }) => {
    const directory = aba === "usuarios" ? { situacao, busca, pagina } : null;

    return {
      query: isReport(aba) ? { aba, periodo, resultado, origem, evento, pagina } : directory,
      assistant: aba === "assistente",
    };
  },
  loader: ({ deps }) => loadPanel({ data: deps }),
  gcTime: 0,
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  head: () => ({ links: panelStyles }),
  component: Dashboard,
});

function Dashboard() {
  const { aba } = Route.useSearch();
  const { account, collapsed } = Route.useLoaderData();

  return <Panel account={account} initialCollapsed={collapsed} section={aba ?? "inicio"} />;
}
