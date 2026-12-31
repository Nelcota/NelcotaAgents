import { expect, test } from "bun:test";

import {
  accountSearch,
  accountSections,
  adminOnly,
  isAccountSection,
  menuSections,
  panelSearch,
} from "./model";

test.each(["admin", "execucoes", "auditoria"] as const)(
  "keeps %s restricted in page search and preserves report filters",
  (aba) => {
    expect(menuSections).toContain(aba);
    expect(adminOnly(aba)).toBe(true);
    const search = { aba, periodo: 14, resultado: "failed", origem: "manual", pagina: 3 } as const;
    expect(accountSearch(accountSearch(panelSearch.parse(search), "sessoes"))).toEqual(search);
    expect(panelSearch.parse({ aba, periodo: 365 }).periodo).toBeUndefined();
  },
);

test("the menu has a single entry for account settings", () => {
  expect(menuSections.filter(isAccountSection)).toEqual(["configuracoes"]);
});

test("settings preserve the selected agent when switching tabs and closing", () => {
  const page = panelSearch.parse({ aba: "agentes", agente: crypto.randomUUID() });
  const profile = accountSearch(page, "configuracoes");
  expect(profile.conta).toBe("configuracoes");

  const security = accountSearch(profile, "seguranca");
  expect(security.conta).toBe("seguranca");
  expect(accountSearch(security)).toEqual(page);
});

test("session filters do not overwrite the underlying directory search", () => {
  const page = panelSearch.parse({
    aba: "usuarios",
    pagina: 3,
    situacao: "pendentes",
    busca: "ana",
  });
  const filtered = { ...accountSearch(page, "sessoes"), filtro: "outras" } as const;

  expect(accountSearch(filtered, "sessoes")).toEqual(filtered);
  expect(accountSearch(filtered, "configuracoes").filtro).toBeUndefined();
  expect(accountSearch(filtered)).toEqual(page);
});

test.each(accountSections)("old %s bookmarks close to the dashboard", (aba) => {
  const bookmark = panelSearch.parse({ aba, filtro: "atual" });

  expect(accountSearch(bookmark)).toEqual({});
});

test("a page name cannot open an account tab", () => {
  expect(panelSearch.parse({ conta: "usuarios" }).conta).toBeUndefined();
});
test("a model survives the settings dialog and unknown models fall back to the list", () => {
  const selection = panelSearch.parse({ aba: "agentes", modelo: "VSL" });
  expect(selection.modelo).toBe("VSL");
  expect(accountSearch(accountSearch(selection, "configuracoes"))).toEqual(selection);
  expect(panelSearch.parse({ aba: "agentes", modelo: "inexistente" }).modelo).toBeUndefined();
});

test("the editor opens from the address and ignores values it does not know", () => {
  const agente = crypto.randomUUID();
  const editing = panelSearch.parse({ aba: "agentes", agente, editar: true });

  expect(accountSearch(accountSearch(editing, "seguranca"))).toEqual(editing);
  expect(panelSearch.parse({ criar: "zero", rotina: "pausa" })).toMatchObject({
    criar: "zero",
    rotina: "pausa",
  });
  expect(panelSearch.parse({ criar: "outro", editar: "sim", rotina: "nunca" })).toEqual({});
});
