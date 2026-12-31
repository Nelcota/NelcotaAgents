import { expect, test } from "bun:test";

import { createServer, isRunnableDevEnvironment } from "vite";

type PanelModule = typeof import("./styles");

async function loadPanelCss() {
  const server = await createServer({
    configFile: false,
    envDir: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const { ssr, client } = server.environments;
    if (!isRunnableDevEnvironment(ssr)) {
      throw new Error("The test requires the Vite SSR runner.");
    }

    const { panelStyles } = await ssr.runner.import<PanelModule>("/src/panel/styles.ts");

    // Resolving ?url alone can succeed even when the browser gets a 500 for the CSS.
    return await Promise.all(
      panelStyles.map(async ({ href }) => {
        const sheet = await client.transformRequest(href + "?direct");

        return sheet?.code ?? "";
      }),
    );
  } finally {
    await server.close();
  }
}

test("Vite serves the panel and both feature stylesheets directly", async () => {
  const sheets = await loadPanelCss();
  expect(sheets).not.toContain("");
  const panel = sheets.findIndex((sheet) => sheet.includes(".workspace {"));
  const agents = sheets.findIndex((sheet) => sheet.includes(".agent-head"));
  const studio = sheets.findIndex((sheet) => sheet.includes(".toy-options"));
  const home = sheets.findIndex((sheet) => sheet.includes(".agent-tiles"));
  const users = sheets.findIndex((sheet) => sheet.includes(".user-menu"));
  expect(agents).toBeGreaterThanOrEqual(0);
  expect(studio).toBeGreaterThan(agents);
  expect(users).toBeGreaterThan(studio);
  expect(panel).toBeGreaterThan(users);
  expect(home).toBeGreaterThan(panel);
});
