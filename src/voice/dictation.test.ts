import { expect, test } from "bun:test";

import { createDictation } from "./dictation";
import { clock, MAX_PIECE_SECONDS, type Transcript } from "./model";

const RATE = 1000;
const CHUNK = 100;

function listen(answers: Transcript[]) {
  const sent: number[] = [];
  const shown: { said: string; draft: string }[] = [];
  const errors: string[] = [];
  const dictation = createDictation({
    rate: RATE,
    send: (samples) => {
      sent.push(samples.length / RATE);

      return Promise.resolve(answers[sent.length - 1] ?? { ok: true, text: "" });
    },
    show: (words) => shown.push(words),
    fail: (error) => errors.push(error),
  });

  // Each tenth of a second lets pending answers arrive, as in a real recording.
  function hear(level: number, seconds: number) {
    return Array.fromAsync({ length: (seconds * RATE) / CHUNK }, async () => {
      dictation.hear(new Float32Array(CHUNK).fill(level));
      await Bun.sleep(0);
    });
  }

  return {
    sent,
    shown,
    errors,
    dictation,
    voice: (s: number) => hear(0.2, s),
    quiet: (s: number) => hear(0, s),
  };
}

const said = (text: string) => ({ ok: true, text }) as const;

test("silence is never sent", async () => {
  const { quiet, dictation, sent } = listen([]);
  await quiet(10);
  expect(await dictation.finish()).toBe("");
  expect(sent).toEqual([]);
});

test("text appears while the person speaks and settles after a pause", async () => {
  const { voice, quiet, dictation, shown } = listen([
    said("preciso"),
    said("Preciso de foco."),
    said("Amanhã cedo."),
  ]);
  await voice(1.6);
  expect(shown).toEqual([{ said: "", draft: "preciso" }]);
  await quiet(1);
  expect(shown.at(-1)).toEqual({ said: "Preciso de foco.", draft: "" });
  await voice(0.5);
  expect(await dictation.finish()).toBe("Preciso de foco. Amanhã cedo.");
});

test("speech without pauses is cut before the longest accepted piece", async () => {
  const { voice, dictation, sent } = listen([]);
  await voice(MAX_PIECE_SECONDS * 2);
  await dictation.finish();
  expect(Math.max(...sent)).toBeLessThanOrEqual(MAX_PIECE_SECONDS);
});

test("a failure keeps what was already understood and stops sending", async () => {
  const { voice, quiet, dictation, sent, errors } = listen([
    said("Primeira"),
    said("Primeira parte."),
    { ok: false, error: "Sem conexão" },
  ]);
  await voice(1.6);
  await quiet(1);
  await voice(4);
  expect(errors).toEqual(["Sem conexão"]);
  expect(sent).toHaveLength(3);
  expect(await dictation.finish()).toBe("Primeira parte.");
});

test("the clock counts minutes and seconds", () => {
  expect([-1, 0, 9.9, 60, 119].map(clock)).toEqual(["0:00", "0:00", "0:09", "1:00", "1:59"]);
});
