import { expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import type { complete } from "../assistant/deepseek.server";
import { executions, usage } from "../database/schema/agents";
import { readTalk } from "./conversation.server";
import { stopTalk } from "./live.server";
import { speech, stopped } from "./model";
import { remaining } from "./quota.server";
import { listAgents } from "./repository.server";
import { beginTalk, execute, type Listener, retryTalk } from "./runner.server";
import { createConfig, fixture, hello } from "./talk-sample";

const photo = {
  kind: "photo",
  name: "shop.jpg",
  content: "/9j/AAAA",
  preview: "/9j/AAAB",
} as const;
const document = { kind: "document", name: "prices.txt", content: "Coffee: 10" } as const;

test("files reach the AI, stay with their question and come back when it is asked again", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig();
    const failing = {
      ...config,
      respond: () => Promise.resolve({ ok: false, error: "Down" } as const),
    };
    await beginTalk(db, "first", { ...hello, files: [photo, document] }, failing);
    const [agent] = await listAgents(db, "first");
    const id = String(agent?.id);
    const [run] = await db.select().from(executions);
    await retryTalk(db, { owner: "first", id, runId: String(run?.id) }, config);
    expect(heard.at(-1)?.input.files).toMatchObject(
      [photo, document].map(({ content }) => ({ content })),
    );

    await execute(db, { owner: "first", id, message: "And now?", scheduled: false }, config);
    expect(heard.at(-1)?.input).toMatchObject({
      question: "And now?",
      history: [
        { question: "Sell coffee", files: [{ content: "/9j/AAAA" }, { content: "Coffee: 10" }] },
      ],
    });

    const shown = await readTalk(db, "first", id);
    expect(shown).toMatchObject({
      results: [
        { files: [{ kind: "photo", name: "shop.jpg", preview: "/9j/AAAB" }, { preview: null }] },
        { prompt: "And now?" },
      ],
    });
    expect(JSON.stringify(shown)).not.toContain("Coffee: 10");
  } finally {
    await close();
  }
});

test("only small pictures made by the browser and readable documents are accepted", () => {
  const say = {
    action: "say",
    id: crypto.randomUUID(),
    message: "Hi",
    messageId: crypto.randomUUID(),
  };
  const accepts = (files: unknown[]) => speech.safeParse({ ...say, files }).success;
  expect(accepts([photo, document])).toBe(true);
  for (const files of [
    [photo, photo, photo, photo],
    [{ ...photo, content: "PHN2Zz4=" }],
    [{ ...photo, preview: "https://example.org/a.jpg" }],
    [{ ...photo, content: "/9j/" + "A".repeat(1400000) }],
    [{ ...document, content: " \0 " }],
    [{ ...document, content: "a".repeat(40001) }],
    [{ ...document, kind: "program" }],
  ]) {
    expect(accepts(files)).toBe(false);
  }
});

function createWriter(parts: readonly string[]) {
  const begun = Promise.withResolvers<{ id: string; runId: string; started: string }>();
  const heardParts: string[] = [];
  const listener: Listener = {
    begin: ({ id, runId, started }) => begun.resolve({ id, runId, started: started.toISOString() }),
    write: (text) => heardParts.push(text),
  };
  // Writes what it has and then waits to be stopped, as a long answer would.
  const respond: typeof complete = async ({ live }) => {
    for (const part of parts) {
      live?.write(part);
    }

    await new Promise((resolve) => {
      live?.signal.addEventListener("abort", resolve);
    });

    return { ok: false, error: "Aborted" };
  };

  return { begun: begun.promise, heardParts, listener, respond };
}

test("stopping keeps what was written, spends the message and obeys only the owner", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig({ personal: 3 });
    const writer = createWriter(["First ", "part"]);
    const { respond, listener } = writer;
    const answer = beginTalk(db, "first", { ...hello, listener }, { ...config, respond });
    const { id, runId, started } = await writer.begun;
    expect((await stopTalk(db, { owner: "second", id, runId, started })).ok).toBe(false);
    expect(await readTalk(db, "first", id)).toMatchObject({ results: [{ status: "running" }] });
    const earlier = { owner: "first", id, runId, started: "2027-01-01T00:00:00.000Z" };
    expect((await stopTalk(db, earlier)).ok).toBe(false);
    expect((await stopTalk(db, { owner: "first", id, runId, started })).ok).toBe(true);
    await answer;
    expect(writer.heardParts).toEqual(["First ", "part"]);
    expect(await readTalk(db, "first", id)).toMatchObject({
      results: [{ status: "done", output: `First part\n\n${stopped}` }],
    });
    expect(await remaining(db, "first", config)).toBe(2);
  } finally {
    await close();
  }
});

test("an answer stopped before its first word can be asked again and is not remembered", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig();
    const { begun, respond, listener } = createWriter([]);
    const answer = beginTalk(db, "first", { ...hello, listener }, { ...config, respond });
    const { id, runId, started } = await begun;
    await stopTalk(db, { owner: "first", id, runId, started });
    await answer;
    await execute(db, { owner: "first", id, message: "Another", scheduled: false }, config);
    expect(heard.at(-1)?.input.history).toEqual([]);
    await retryTalk(db, { owner: "first", id, runId }, config);
    expect(await readTalk(db, "first", id)).toMatchObject({
      results: [
        { prompt: "Another" },
        { prompt: "Sell coffee", status: "done", output: "Answer 2" },
      ],
    });
  } finally {
    await close();
  }
});

test("an answer written by another process is closed, and its late end changes nothing", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig({ personal: 3 });
    const asked = Promise.withResolvers<undefined>();
    const late = Promise.withResolvers<Awaited<ReturnType<typeof complete>>>();
    const respond: typeof complete = () => {
      asked.resolve(undefined);

      return late.promise;
    };

    const answer = beginTalk(db, "first", hello, { ...config, respond });
    await asked.promise;
    const [run] = await db.select().from(executions);
    const id = String(run?.agentId);
    const started = String(run?.started.toISOString());
    await stopTalk(db, { owner: "first", id, runId: String(run?.id), started });
    late.resolve({ ok: false, error: "Late" });
    await answer;
    expect(await readTalk(db, "first", id)).toMatchObject({ results: [{ output: stopped }] });
    expect(await remaining(db, "first", config)).toBe(2);
  } finally {
    await close();
  }
});

test("the conversation tells how the last routine went", async () => {
  const { database: db, close } = await fixture();
  try {
    await beginTalk(db, "first", hello, createConfig().config);
    const [agent] = await listAgents(db, "first");
    const agentId = String(agent?.id);
    expect(await readTalk(db, "first", agentId)).toHaveProperty("routine", undefined);
    await db
      .insert(executions)
      .values({ agentId, prompt: "Report", scheduled: true, status: "failed", output: "Down" });
    expect(await readTalk(db, "first", agentId)).toMatchObject({ routine: { status: "failed" } });
  } finally {
    await close();
  }
});

test("files that keep failing stop being accepted, and plain messages still are", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    const respond = () => Promise.resolve({ ok: false, error: "Down" } as const);
    await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    const job = { owner: "first", id: String(agent?.id), message: "Look", scheduled: false };
    const upload = async () => execute(db, { ...job, files: [document] }, { ...config, respond });
    for (let sent = 0; sent < 10; sent += 1) {
      // eslint-disable-next-line no-await-in-loop -- an agent answers one message at a time
      expect((await upload()).ok).toBe(true);
    }

    expect((await upload()).ok).toBe(false);
    expect((await execute(db, job, config)).ok).toBe(true);
    expect(await remaining(db, "first", config)).toBe(18);
  } finally {
    await close();
  }
});

test("an interrupted answer is returned once, even without a message left for today", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    await beginTalk(db, "first", hello, config);
    const [run] = await db.select().from(executions);
    const retry = { owner: "first", id: String(run?.agentId), runId: String(run?.id) };
    const day = "2026-12-31";
    await db.insert(usage).values({ day, bucket: "user:first", count: 5 });
    const started = new Date("2026-12-31T15:00:00Z");
    await db.update(executions).set({ status: "running", output: "", started });
    const empty = { ...config, personal: 0 };
    expect((await retryTalk(db, retry, empty)).ok).toBe(false);
    expect((await retryTalk(db, retry, empty)).ok).toBe(false);
    expect(await db.select().from(usage).where(eq(usage.day, day))).toMatchObject([{ count: 4 }]);
  } finally {
    await close();
  }
});
