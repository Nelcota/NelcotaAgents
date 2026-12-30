import { z } from "zod";

import { castDesign } from "./cast/design";
import { flowerDesign } from "./flower/design";

export const rhythms = ["manual", "daily", "weekdays", "monday"] as const;
export const rhythmNames = {
  manual: "Sob demanda",
  daily: "Todos os dias",
  weekdays: "Segunda a sexta",
  monday: "Toda segunda-feira",
};
export const MAX_AGENTS = 12;
export const RUN_EXPIRY_MS = 120000;
// Flowers saved before the cast keep their look until the person changes it.
export const design = z.discriminatedUnion("body", [castDesign, flowerDesign]);
export const definition = z.strictObject({
  name: z.string().trim().min(1).max(42),
  appearance: design,
  instructions: z.string().trim().min(1).max(1800),
  task: z.string().trim().min(1).max(2400),
  rhythm: z.enum(rhythms),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
export const agentCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("save"), id: z.uuid().optional(), values: definition }),
  z.strictObject({ action: z.literal("pause"), id: z.uuid(), paused: z.boolean() }),
  z.strictObject({ action: z.literal("remove"), id: z.uuid() }),
  z.strictObject({ action: z.literal("run"), id: z.uuid(), message: z.string().trim().max(2400) }),
  z.strictObject({ action: z.literal("history"), id: z.uuid() }),
]);
export type Look = z.infer<typeof design>;
export type Definition = z.infer<typeof definition>;
export type Command = z.infer<typeof agentCommand>;
export type Profile = Definition & { id: string; paused: boolean; nextAt: string | null };
export type Result = {
  id: string;
  prompt: string;
  scheduled: boolean;
  started: string;
  status: "running" | "done" | "failed";
  output: string;
};
export type Reply =
  | {
      ok: true;
      id: string;
      runId?: string;
      results?: Result[];
      available?: number;
      nextAt?: string | null;
    }
  | { ok: false; error: string };
