import type { Profile } from "../model";
import { type Preset, presets } from "../presets";

export type AgentFunction = { label: string; text: string };

const general: AgentFunction[] = [
  { label: "Resumir um texto", text: "Resuma este texto: " },
  { label: "Gerar ideias", text: "Me dê ideias sobre " },
  { label: "Revisar um texto", text: "Revise este texto: " },
];

type Origin = Pick<Profile, "instructions"> & { model?: string | null };

// Agents created in the editor have no recorded model, but may still follow its instructions.
function modelOf({ model, instructions }: Origin) {
  return (
    presets.find((preset) => preset.name === model) ??
    presets.find((preset) => preset.instructions === instructions)
  );
}

export function pitchOf(agent: Origin) {
  return modelOf(agent)?.pitch ?? "Me conte o que você precisa.";
}

export function functionsOf(agent: Origin & Pick<Profile, "task">): readonly AgentFunction[] {
  const model = modelOf(agent);
  if (model !== undefined) {
    return model.functions;
  }

  return [{ label: "Fazer a tarefa principal", text: agent.task }, ...general];
}

// A model already in use opens its own conversation instead of creating a copy.
export function chatWith(preset: Preset, agents: readonly Pick<Profile, "id" | "model">[]) {
  const owned = agents.find(({ model }) => model === preset.name);

  return owned === undefined
    ? ({ aba: "agentes", modelo: preset.name } as const)
    : ({ aba: "agentes", agente: owned.id } as const);
}

export function insertInto(draft: string, text: string) {
  return draft.trim() === "" ? text : `${draft.trimEnd()}\n${text}`;
}
