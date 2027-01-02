import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { LoadFailure, NotFound } from "../errors/page";

import ui from "../../design/ui.css?url";
import stylesheet from "../auth/access.css?url";
import errors from "../errors/errors.css?url";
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
      { rel: "stylesheet", href: errors },
      { rel: "stylesheet", href: icons },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Document,
  notFoundComponent: NotFound,
  errorComponent: LoadFailure,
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
