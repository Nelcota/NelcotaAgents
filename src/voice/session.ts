import { transcribeVoice } from "./actions";
import { type Microphone, openMicrophone, toWav } from "./audio/microphone";
import { loudness } from "./audio/piece";
import { createDictation } from "./dictation";
import { MAX_RECORDING_SECONDS, type Transcript } from "./model";

const REQUEST_TIMEOUT_MS = 25000;
// People press the button on their last syllable, and sound arrives in small blocks.
const TAIL_MS = 150;

export type Words = { said: string; draft: string };
export type Session = ReturnType<typeof openSession>;
type Options = {
  level: (value: number) => void;
  show: (words: Words) => void;
  fail: (error: string) => void;
  stop: () => void;
};

async function request(wav: Promise<Blob>, canceled: AbortSignal): Promise<Transcript> {
  try {
    const body = new FormData();
    body.append("audio", await wav, "voice.wav");
    const signal = AbortSignal.any([canceled, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]);

    return await transcribeVoice({ data: body, signal });
  } catch {
    return { ok: false, error: "A conexão falhou durante a transcrição. Tente de novo." };
  }
}

export function openSession({ level, show, fail, stop }: Options) {
  const control = new AbortController();
  const { signal } = control;
  let microphone: Microphone | undefined;
  let dictation: ReturnType<typeof createDictation> | undefined;
  let limit: ReturnType<typeof setTimeout> | undefined;

  async function open() {
    const opened = await openMicrophone();
    if (signal.aborted) {
      await opened.close();

      return;
    }

    const { rate } = opened;
    const words = createDictation({
      rate,
      send: (samples) => request(toWav(samples, rate), signal),
      show: (next) => !signal.aborted && show(next),
      fail: (reason) => {
        if (!signal.aborted) {
          fail(reason);
          stop();
        }
      },
    });
    opened.listen((samples) => {
      level(loudness(samples));
      words.hear(samples);
    });
    limit = setTimeout(stop, MAX_RECORDING_SECONDS * 1000);
    microphone = opened;
    dictation = words;
  }

  async function finish() {
    clearTimeout(limit);
    await new Promise((resolve) => setTimeout(resolve, TAIL_MS));
    await microphone?.close();

    return (await dictation?.finish()) ?? "";
  }

  function cancel() {
    clearTimeout(limit);
    control.abort();
    microphone?.close().catch(reportError);
  }

  return { open, finish, cancel };
}

export function explain(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "O microfone está bloqueado. Libere nas permissões do navegador e tente de novo.";
  }

  if (name === "NotFoundError") {
    return "Nenhum microfone foi encontrado neste aparelho.";
  }

  return "Não foi possível usar o microfone. Tente de novo.";
}
