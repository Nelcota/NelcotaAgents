import { z } from "zod";

export const MAX_PROMPT = 4000;
export const MAX_HISTORY = 4;
export const MAX_ANSWER = 16000;
const question = z.string().trim().min(1).max(MAX_PROMPT);
const turn = z.strictObject({
  question,
  answer: z.string().trim().min(1).max(MAX_ANSWER),
});

export const chatInput = z.strictObject({
  question,
  history: z.array(turn).max(MAX_HISTORY),
});

export type Turn = z.infer<typeof turn>;
export type ChatInput = z.infer<typeof chatInput>;
export type ChatResult =
  { ok: true; answer: string; truncated: boolean } | { ok: false; error: string };
