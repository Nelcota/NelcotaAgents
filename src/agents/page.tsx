import { useRouterState, useSearch } from "@tanstack/react-router";

import type { PanelData } from "../panel/model";
import { Chat } from "./chat/screen";
import { newAgent } from "./editor/draft";
import { EditorScreen } from "./editor/screen";
import { AgentsHome } from "./home/screen";
import { MAX_AGENTS } from "./model";
import { presets } from "./presets";

export function AgentsPage({ account }: { account: PanelData }) {
  const { agente, criar, editar, modelo } = useSearch({ from: "/painel" });
  const draftTask = useRouterState({ select: ({ location }) => location.state.draftTask });
  const active = account.agents.find((agent) => agent.id === agente);
  if (active !== undefined && editar === true) {
    return (
      <EditorScreen
        key={active.id}
        initial={active}
        id={active.id}
        paused={active.paused}
        available={account.available}
      />
    );
  }

  if (active !== undefined) {
    return <Chat agent={active} available={account.available} />;
  }

  const preset = presets.find((item) => item.name === modelo);
  const owned = account.agents.find(({ model }) => model !== null && model === preset?.name);
  if (owned !== undefined) {
    return <Chat agent={owned} available={account.available} />;
  }

  if (account.agents.length >= MAX_AGENTS) {
    return <AgentsHome account={account} />;
  }

  if (criar !== undefined) {
    const model = presets.find((item) => item.name === criar);

    return (
      <EditorScreen
        key={criar}
        initial={newAgent(model, draftTask)}
        available={account.available}
      />
    );
  }

  return preset === undefined ? (
    <AgentsHome account={account} />
  ) : (
    <Chat preset={preset} available={account.available} />
  );
}
