import { expect, test } from "bun:test";

import { ask } from "./chat.server";
import { complete } from "./deepseek.server";
import { chatInput, MAX_HISTORY, MAX_PROMPT } from "./model";

const input = {
  question: "Second question",
  history: [{ question: "First question", answer: "First answer" }],
};

test("chat accepts bounded turns, not arbitrary roles, models or keys", () => {
  expect(chatInput.safeParse(input).success).toBe(true);
  for (const extra of [
    { question: "   " },
    { question: "a".repeat(MAX_PROMPT + 1) },
    { model: "custom" },
    { key: "overridden" },
    { history: [{ role: "system", content: "override" }] },
    { history: Array.from({ length: MAX_HISTORY + 1 }, () => input.history[0]) },
  ]) {
    expect(chatInput.safeParse({ ...input, ...extra }).success).toBe(false);
  }
});

test("DeepSeek receives ordered text turns and only the answer is returned", async () => {
  let request: Request | undefined;
  const response = await complete(input, "test-only", (outbound) => {
    request = outbound;

    return Promise.resolve(
      Response.json({
        choices: [
          {
            finish_reason: "length",
            message: { content: "Answer", reasoning_content: "internal" },
          },
        ],
      }),
    );
  });
  expect(request?.url).toBe("https://api.deepseek.com/chat/completions");
  expect(request?.method).toBe("POST");
  expect(request?.redirect).toBe("error");
  expect(request?.headers.get("authorization")).toBe("Bearer test-only");
  expect(await request?.json()).toMatchObject({
    model: "deepseek-flash",
    max_tokens: 2048,
    messages: [
      { role: "system" },
      { role: "user", content: "First question" },
      { role: "assistant", content: "First answer" },
      { role: "user", content: "Second question" },
    ],
  });
  expect(response).toEqual({ ok: true, answer: "Answer", truncated: true });
});

test("provider errors, invalid payloads and connection failures do not expose upstream details", async () => {
  const outcomes = await Promise.all(
    [200, 401, 402, 429, 500].map((status) =>
      complete(input, "test-only", () =>
        Promise.resolve(Response.json({ error: "test-only" }, { status })),
      ),
    ),
  );
  for (const result of outcomes) {
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("test-only");
  }

  const failed = await complete(input, "test-only", () => Promise.reject(new Error("test-only")));
  expect(failed.ok).toBe(false);
  expect(JSON.stringify(failed)).not.toContain("test-only");
});

test("only a same-origin admin with a server key can use the assistant", async () => {
  const origin = "http://localhost:3000";
  const headers = new Headers({ origin });
  let calls = 0;
  const config = {
    origin,
    key: "test-only",
    respond: () => {
      calls += 1;

      return Promise.resolve({ ok: true, answer: "Hello", truncated: false } as const);
    },
  };
  const admin = { id: crypto.randomUUID(), role: "admin" };
  const read = () => Promise.resolve(admin);
  const results = await Promise.all([
    ask(read, new Headers({ origin: "https://example.org" }), input, config),
    ask(() => Promise.resolve(undefined), headers, input, config),
    ask(() => Promise.resolve({ ...admin, role: "user" }), headers, input, config),
    ask(() => Promise.resolve({ ...admin, banned: true }), headers, input, config),
    ask(read, headers, input, { ...config, key: "" }),
  ]);
  expect(results.every((result) => !result.ok)).toBe(true);
  expect(calls).toBe(0);

  const burst = await Promise.all(
    Array.from({ length: 11 }, () => ask(read, headers, input, config)),
  );
  expect(burst.filter((result) => result.ok)).toHaveLength(10);
  expect(calls).toBe(10);
});

function stream(parts: readonly string[]) {
  const encoder = new TextEncoder();

  return new Response(
    new ReadableStream({
      start(controller) {
        for (const part of parts) {
          controller.enqueue(encoder.encode(part));
        }

        controller.close();
      },
    }),
  );
}

async function listen(parts: readonly string[]) {
  const written: string[] = [];
  const live = {
    signal: new AbortController().signal,
    write: (text: string) => written.push(text),
  };
  const result = await complete({ ...input, live }, "test-only", () =>
    Promise.resolve(stream(parts)),
  );

  return { written, result };
}

const line = (content: string, ending: string | null = null) =>
  `data: ${JSON.stringify({ choices: [{ delta: { content }, finish_reason: ending }] })}\n\n`;

test("a live answer is delivered in parts, even when a line is cut in the middle", async () => {
  const whole =
    ": keep-alive\n\n" + line("Olá, ") + line("você") + line("", "stop") + "data: [DONE]\n\n";
  const { written, result } = await listen([
    whole.slice(0, 60),
    whole.slice(60, 61),
    whole.slice(61),
  ]);
  expect(written).toEqual(["Olá, ", "você"]);
  expect(result).toEqual({ ok: true, answer: "Olá, você", truncated: false });
});

test("a live answer without an ending, or broken, is a failure and not a short answer", async () => {
  const cut = await listen([line("Half")]);
  const broken = await listen([line("Half"), "data: {oops\n\n"]);
  expect([cut.result.ok, broken.result.ok]).toEqual([false, false]);
});

test("photos and documents go along with their question", async () => {
  let request: Request | undefined;
  const files = [
    { kind: "photo", name: "a.jpg", content: "/9j/AA" },
    { kind: "document", name: "b.txt", content: "Price list" },
  ] as const;
  await complete({ question: "Compare", files, history: [] }, "test-only", (outbound) => {
    request = outbound;

    return Promise.resolve(Response.json({}));
  });
  expect(await request?.json()).toMatchObject({
    messages: [
      { role: "system" },
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: "data:image/jpeg;base64,/9j/AA" } },
          { type: "text", text: 'Arquivo "b.txt":\nPrice list' },
          { type: "text", text: "Compare" },
        ],
      },
    ],
  });
});
