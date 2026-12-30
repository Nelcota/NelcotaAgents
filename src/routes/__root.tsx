import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import ui from "../../design/ui.css?url";
import stylesheet from "../auth/access.css?url";
import icons from "../icons/icons.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { name: "color-scheme", content: "dark" },
      { name: "theme-color", content: "#0b0b0d" },
    ],
    links: [
      { rel: "stylesheet", href: ui },
      { rel: "stylesheet", href: stylesheet },
      { rel: "stylesheet", href: icons },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Document,
  notFoundComponent: () => (
    <main className="fallback">
      <h1>Página não encontrada</h1>
      <a href="/">Voltar ao início</a>
    </main>
  ),
  errorComponent: () => (
    <main className="fallback">
      <h1>Não foi possível abrir sua conta</h1>
      <a href="/">Tentar novamente</a>
    </main>
  ),
});

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
