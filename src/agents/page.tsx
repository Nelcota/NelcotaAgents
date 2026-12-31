import { useRouterState, useSearch } from "@tanstack/react-router";

import type { PanelData } from "../panel/model";
import { AgentDetail } from "./detail";
import { newAgent } from "./editor/draft";
import { EditorScreen } from "./editor/screen";
import { AgentsHome } from "./home/screen";
import { Launcher } from "./launcher";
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
    return <AgentDetail key={active.id + active.days.join() + active.time} agent={active} />;
  }

  // Another tab can reach the limit while someone writes here. Saving tells them, and the text stays.
  if (criar !== undefined) {
    const preset = presets.find((item) => item.name === criar);

    return (
      <EditorScreen
        key={criar}
        initial={newAgent(preset, draftTask)}
        available={account.available}
      />
    );
  }

  if (account.agents.length >= MAX_AGENTS) {
    return <AgentsHome account={account} />;
  }

  const preset = presets.find((item) => item.name === modelo);

  return preset === undefined ? (
    <AgentsHome account={account} />
  ) : (
    <Launcher key={preset.name} preset={preset} />
  );
}
