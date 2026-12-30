import { z } from "zod";

import { errors, timeoutMessage } from "../../assistant/deepseek.server";
import { MAX_TRANSCRIPT, type Transcript } from "../model";

const recognition = z.object({ text: z.string().trim().max(MAX_TRANSCRIPT) });
const unavailable = "Não foi possível transcrever a sua fala. Tente novamente.";
const TIMEOUT_MS = 20000;

type Send = (request: Request) => Promise<Response>;

export async function transcribe(
  audio: Blob,
  key: string,
  send: Send = fetch,
): Promise<Transcript> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const body = new FormData();
  body.append("file", audio, "voice.wav");
  try {
    const response = await send(
      new Request("https://api.deepseek.com/v1/tools/asr", {
        method: "POST",
        redirect: "error",
        signal,
        headers: { Authorization: `Bearer ${key}` },
        body,
      }),
    );
    if (!response.ok) {
      return { ok: false, error: errors.get(response.status) ?? unavailable };
    }

    const parsed = recognition.safeParse(await response.json());
    if (!parsed.success) {
      return { ok: false, error: unavailable };
    }

    return { ok: true, text: parsed.data.text };
  } catch {
    return { ok: false, error: signal.aborted ? timeoutMessage : unavailable };
  }
}
