import { expect, test } from "bun:test";

import { createTestDatabase } from "../../database/test-database";
import { encodeWav } from "../audio/wav";
import { MAX_PIECE_SECONDS, SAMPLE_RATE } from "../model";
import { hearVoice } from "./access.server";
import { transcribe } from "./transcribe.server";

const origin = "http://localhost:3000";
const config = {
  origin,
  key: "test-only",
  personal: 5,
  project: 8,
  respond: () => Promise.resolve({ ok: true, text: "Olá" } as const),
};

function recording(seconds: number) {
  const body = new FormData();
  body.append("audio", encodeWav(new Float32Array(Math.round(seconds * SAMPLE_RATE))));

  return body;
}

function call(body: FormData, id = "first") {
  return { headers: new Headers({ origin }), currentUser: () => Promise.resolve({ id }), body };
}

test("strangers, blocked accounts and other sites cannot spend the voice allowance", async () => {
  const { database, close } = await createTestDatabase();
  try {
    let calls = 0;
    const respond = () => {
      calls += 1;

      return config.respond();
    };

    const valid = call(recording(1));
    const forbidden = [
      { ...valid, headers: new Headers({ origin: "https://example.com" }) },
      { ...valid, headers: new Headers() },
      { ...valid, currentUser: () => Promise.resolve(undefined) },
      { ...valid, currentUser: () => Promise.resolve({ id: "first", banned: true }) },
    ];
    const replies = await Promise.all(
      forbidden.map((attempt) => hearVoice(database, attempt, { ...config, respond })),
    );
    expect(replies.map(({ ok }) => ok)).toEqual([false, false, false, false]);

    expect((await hearVoice(database, valid, { ...config, respond, key: "" })).ok).toBe(false);
    expect(calls).toBe(0);
  } finally {
    await close();
  }
});

test("only recordings in the expected format and length are accepted", async () => {
  const { database, close } = await createTestDatabase();
  try {
    const text = new FormData();
    text.append("audio", "not a file");
    const page = new FormData();
    page.append("audio", new Blob(["<html>".repeat(100)]));
    const refused = [new FormData(), text, page, recording(0.05), recording(MAX_PIECE_SECONDS + 1)];
    const roomy = { ...config, personal: 100, project: 100 };
    const replies = await Promise.all(
      refused.map((body) => hearVoice(database, call(body), roomy)),
    );
    expect(replies.filter(({ ok }) => ok)).toEqual([]);

    expect((await hearVoice(database, call(recording(MAX_PIECE_SECONDS)), roomy)).ok).toBe(true);
  } finally {
    await close();
  }
});

test("the daily allowance counts seconds, per account and for everyone", async () => {
  const { database, close } = await createTestDatabase();
  try {
    const attempts = await Promise.all(
      [2, 2, 2].map((seconds) => hearVoice(database, call(recording(seconds)), config)),
    );
    expect(attempts.filter(({ ok }) => ok)).toHaveLength(2);
    expect((await hearVoice(database, call(recording(1)), config)).ok).toBe(true);
    expect((await hearVoice(database, call(recording(4), "second"), config)).ok).toBe(false);
    expect((await hearVoice(database, call(recording(3), "second"), config)).ok).toBe(true);
  } finally {
    await close();
  }
});

test("the provider receives only the audio, and its errors stay hidden", async () => {
  let request: Request | undefined;
  let fields: string[] = [];
  const audio = encodeWav(new Float32Array(1600));
  const reply = await transcribe(audio, "test-only", async (outbound) => {
    request = outbound;
    fields = [...(await outbound.formData()).keys()];

    return Response.json({ request_id: "x", text: " Olá ", duration_ms: 100 });
  });
  expect(reply).toEqual({ ok: true, text: "Olá" });
  expect(request?.url).toBe("https://api.deepseek.com/v1/tools/asr");
  expect(request?.headers.get("authorization")).toBe("Bearer test-only");
  expect(fields).toEqual(["file"]);

  const outcomes = await Promise.all([
    ...[200, 401, 413, 429, 503].map((status) =>
      transcribe(audio, "test-only", () =>
        Promise.resolve(Response.json({ error: "test-only" }, { status })),
      ),
    ),
    transcribe(audio, "test-only", () => Promise.reject(new Error("test-only"))),
  ]);
  for (const outcome of outcomes) {
    expect(outcome.ok).toBe(false);
    expect(JSON.stringify(outcome)).not.toContain("test-only");
  }
});
