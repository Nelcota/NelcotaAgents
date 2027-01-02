import { z } from "zod";

import { attachment, type Enclosure, MAX_FILES } from "./attachment";
import { castDesign } from "./cast/design";
import { flowerDesign } from "./flower/design";
import { presets } from "./presets";

export const MAX_AGENTS = 12;
export const MAX_NAME = 42;
export const MAX_INSTRUCTIONS = 1800;
export const MAX_TASK = 2400;
export const RUN_EXPIRY_MS = 120000;
export const interrupted = "A resposta foi interrompida. Tente de novo.";
export const stopped = "Você parou esta resposta.";
// Flowers saved before the cast keep their look until the person changes it.
export const design = z.discriminatedUnion("body", [castDesign, flowerDesign]);
// ISO weekdays. An empty list means the agent only runs when asked.
const schedule = z
  .array(z.int().min(1).max(7))
  .max(7)
  .refine((days) => new Set(days).size === days.length)
  .transform((days) => days.toSorted((a, b) => a - b));
export const draft = z.strictObject({
  name: z.string().trim().min(1).max(MAX_NAME),
  instructions: z.string().trim().min(1).max(MAX_INSTRUCTIONS),
  task: z.string().trim().min(1).max(MAX_TASK),
});
export const definition = z.strictObject({
  ...draft.shape,
  appearance: design,
  days: schedule,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
export const agentCommand = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("save"),
    id: z.uuid().optional(),
    // Chosen by the browser for a new agent, so saving again finds it instead of adding another.
    newId: z.uuid().optional(),
    values: definition,
  }),
  z.strictObject({ action: z.literal("pause"), id: z.uuid(), paused: z.boolean() }),
  z.strictObject({ action: z.literal("remove"), id: z.uuid() }),
  z.strictObject({
    action: z.literal("run"),
    id: z.uuid(),
    message: z.string().trim().max(MAX_TASK),
  }),
  z.strictObject({ action: z.literal("history"), id: z.uuid() }),
]);
// The same message keeps its ID when it is sent again, and is only charged once.
const spoken = {
  message: z.string().trim().min(1).max(MAX_TASK),
  messageId: z.uuid(),
  files: z.array(attachment).max(MAX_FILES).optional(),
};
export const talkCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("read"), id: z.uuid() }),
  z.strictObject({ action: z.literal("renew"), id: z.uuid() }),
  // The start tells one attempt from another, so a late request never ends a newer one.
  z.strictObject({
    action: z.literal("stop"),
    id: z.uuid(),
    runId: z.uuid(),
    started: z.iso.datetime(),
  }),
]);
// These are answered little by little.
export const speech = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("say"), id: z.uuid(), ...spoken }),
  z.strictObject({ action: z.literal("retry"), id: z.uuid(), runId: z.uuid() }),
  z.strictObject({
    action: z.literal("begin"),
    model: z.enum(presets.map(({ name }) => name)),
    ...spoken,
  }),
]);
export type Look = z.infer<typeof design>;
export type Definition = z.infer<typeof definition>;
export type Draft = z.infer<typeof draft>;
export type Command = z.infer<typeof agentCommand>;
export type TalkCommand = z.infer<typeof talkCommand>;
export type Speech = z.infer<typeof speech>;
export type Letter = Pick<Extract<Speech, { action: "say" }>, "message" | "messageId" | "files">;
export type Profile = Definition & {
  id: string;
  paused: boolean;
  nextAt: string | null;
  // The most recent run did not finish.
  failed: boolean;
  model: string | null;
};
export type Result = {
  id: string;
  prompt: string;
  scheduled: boolean;
  started: string;
  status: "running" | "done" | "failed";
  output: string;
  files?: Enclosure[];
};
export type Reply =
  | {
      ok: true;
      id: string;
      runId?: string;
      results?: Result[];
      available?: number;
      nextAt?: string | null;
      // The last time the agent worked on its own.
      routine?: Pick<Result, "started" | "status"> | undefined;
    }
  | { ok: false; error: string };
export type News =
  | { kind: "started"; id: string; runId: string; started: string }
  | { kind: "text"; text: string }
  | { kind: "finished"; reply: Reply };
export type Rehearsal =
  | { ok: true; answer: string; available: number }
  | { ok: false; error: string; available?: number };
