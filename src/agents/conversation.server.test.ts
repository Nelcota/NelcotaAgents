import { expect, test } from "bun:test";

import { eq, sql } from "drizzle-orm";

import type { complete } from "../assistant/deepseek.server";
import { agents, executions } from "../database/schema/agents";
import { user } from "../database/schema/auth";
import { createTestDatabase } from "../database/test-database";
import { starter } from "./cast/design";
import { readTalk, renewTalk } from "./conversation.server";
import { MAX_AGENTS, talkCommand } from "./model";
import { remaining } from "./quota.server";
import { listAgents } from "./repository.server";
import { beginTalk, execute, retryTalk } from "./runner.server";

type Heard = Parameters<typeof complete>;

function createConfig(fields: { personal?: number } = {}) {
  const heard: { input: Heard[0]; persona: Heard[3] }[] = [];
  const respond: typeof complete = (input, _key, _send, persona) => {
    heard.push({ input, persona });

    return Promise.resolve({ ok: true, answer: `Answer ${heard.length}`, truncated: false });
  };

  return { heard, config: { key: "test-only", personal: 20, project: 50, respond, ...fields } };
}

async function fixture() {
  const context = await createTestDatabase();
  await context.database
    .insert(user)
    .values(["first", "second"].map((id) => ({ id, email: id + "@example.org", name: id })));

  return context;
}

const hello = { model: "Lume", message: "Sell coffee", messageId: crypto.randomUUID() } as const;

test("the first message turns a model into an agent that already answers", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    const reply = await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    expect(reply).toMatchObject({ ok: true, id: String(agent?.id) });
    expect(agent).toMatchObject({ name: "Lume", days: [] });
    expect(await readTalk(db, "first", String(agent?.id))).toMatchObject({
      ok: true,
      results: [{ prompt: "Sell coffee", output: "Answer 1", status: "done" }],
    });
  } finally {
    await close();
  }
});

test("the agent receives what was said, in order, and never the routine reports", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig();
    await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    const id = String(agent?.id);
    await db
      .insert(executions)
      .values({ agentId: id, prompt: "Report", scheduled: true, status: "done", output: "Old" });
    await execute(db, { owner: "first", id, message: "The second", scheduled: false }, config);
    await execute(db, { owner: "first", id, message: "And now?", scheduled: false }, config);

    expect(heard.at(-1)?.input).toEqual({
      question: "And now?",
      history: [
        { question: "Sell coffee", answer: "Answer 1" },
        { question: "The second", answer: "Answer 2" },
      ],
    });
  } finally {
    await close();
  }
});

test("a new conversation forgets the previous one without erasing the history", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig();
    await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    const id = String(agent?.id);
    expect((await renewTalk(db, "first", id)).ok).toBe(true);
    expect(await readTalk(db, "first", id)).toMatchObject({ results: [] });
    await execute(db, { owner: "first", id, message: "Fresh", scheduled: false }, config);

    expect(heard.at(-1)?.input.history).toEqual([]);
    expect(await db.$count(executions, eq(executions.agentId, id))).toBe(2);
  } finally {
    await close();
  }
});

test("a message that waited for a new conversation belongs to it", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    const id = String(agent?.id);
    const waited = await db.transaction(async (tx) => {
      await tx.select().from(agents).where(eq(agents.id, id)).for("update");
      const said = execute(db, { owner: "first", id, message: "Late", scheduled: false }, config);
      await Bun.sleep(200);
      await tx
        .update(agents)
        .set({ talkSince: sql`clock_timestamp()` })
        .where(eq(agents.id, id));

      return { said };
    });
    expect((await waited.said).ok).toBe(true);
    expect(await readTalk(db, "first", id)).toMatchObject({ results: [{ prompt: "Late" }] });
  } finally {
    await close();
  }
});

test("repeated first messages keep a single agent", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    const replies = await Promise.all(
      [1, 2, 3].map(() =>
        beginTalk(db, "first", { ...hello, messageId: crypto.randomUUID() }, config),
      ),
    );
    expect(replies.some(({ ok }) => ok)).toBe(true);
    expect(await db.$count(agents)).toBe(1);
  } finally {
    await close();
  }
});

test("a message sent again returns its first answer and spends the quota once", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig({ personal: 2 });
    const replies = await Promise.all([1, 2, 3].map(() => beginTalk(db, "first", hello, config)));
    expect(replies.map(({ ok }) => ok)).toEqual([true, true, true]);
    expect(new Set(replies.map((reply) => JSON.stringify(reply))).size).toBe(1);
    expect(heard).toHaveLength(1);

    const [agent] = await listAgents(db, "first");
    const id = String(agent?.id);
    const messageId = crypto.randomUUID();
    const job = { owner: "first", id, message: "And now?", messageId, scheduled: false };
    const answered = await execute(db, job, config);
    // The quota is over, but nothing new is being asked.
    expect(await remaining(db, "first", config)).toBe(0);
    expect(await execute(db, job, config)).toEqual(answered);
    expect(heard).toHaveLength(2);
    expect(await db.$count(executions)).toBe(2);

    const other = { ...job, messageId: crypto.randomUUID() };
    expect((await execute(db, other, config)).ok).toBe(false);
    expect((await execute(db, { ...job, owner: "second" }, config)).ok).toBe(false);
  } finally {
    await close();
  }
});

test("a failed message runs again in its place and is charged only when it is answered", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig({ personal: 2 });
    const failure = { ok: false, error: "No answer" } as const;
    const broken = { ...config, respond: () => Promise.resolve(failure) };
    const first = await beginTalk(db, "first", hello, broken);
    const [agent] = await listAgents(db, "first");
    const [run] = await db.select().from(executions);
    const retry = { owner: "first", id: String(agent?.id), runId: String(run?.id) };
    expect(first).toMatchObject({ ok: true, runId: retry.runId });
    expect(await remaining(db, "first", config)).toBe(2);

    await retryTalk(db, retry, broken);
    expect(await remaining(db, "first", config)).toBe(2);
    expect((await retryTalk(db, { ...retry, owner: "second" }, config)).ok).toBe(false);
    expect((await retryTalk(db, { ...retry, runId: crypto.randomUUID() }, config)).ok).toBe(false);

    const attempts = await Promise.all([1, 2].map(() => retryTalk(db, retry, config)));
    expect(attempts.some(({ ok }) => ok)).toBe(true);
    expect(heard).toHaveLength(1);
    expect(heard[0]?.input).toEqual({ question: "Sell coffee", history: [] });
    expect(await remaining(db, "first", config)).toBe(1);
    expect(await readTalk(db, "first", retry.id)).toMatchObject({
      results: [{ id: retry.runId, prompt: "Sell coffee", status: "done", output: "Answer 1" }],
    });
    // An answer that exists is returned, never asked again.
    expect((await retryTalk(db, retry, config)).ok).toBe(true);
    expect(heard).toHaveLength(1);
  } finally {
    await close();
  }
});

test("an interrupted answer is not charged twice, and is given back if it fails again", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig({ personal: 3 });
    await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    const [run] = await db.select().from(executions);
    const retry = { owner: "first", id: String(agent?.id), runId: String(run?.id) };
    const abandon = () =>
      db.update(executions).set({ status: "running", started: sql`now() - interval '3 minutes'` });
    await abandon();
    expect((await retryTalk(db, retry, config)).ok).toBe(true);
    expect(await remaining(db, "first", config)).toBe(2);

    await abandon();
    const failure = { ok: false, error: "No answer" } as const;
    await retryTalk(db, retry, { ...config, respond: () => Promise.resolve(failure) });
    expect(await remaining(db, "first", config)).toBe(3);
  } finally {
    await close();
  }
});

test("a late answer of an abandoned attempt never replaces the new one or its charge", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig({ personal: 3 });
    const late = Promise.withResolvers<Awaited<ReturnType<typeof complete>>>();
    const asked = Promise.withResolvers<undefined>();
    const slow = {
      ...config,
      respond: () => {
        asked.resolve(undefined);

        return late.promise;
      },
    };
    const first = beginTalk(db, "first", hello, slow);
    await asked.promise;
    const [agent] = await listAgents(db, "first");
    const [run] = await db.select().from(executions);
    const id = String(agent?.id);
    await db.update(executions).set({ started: sql`now() - interval '3 minutes'` });
    await retryTalk(db, { owner: "first", id, runId: String(run?.id) }, config);
    late.resolve({ ok: false, error: "Too late" });
    await first;
    expect(await readTalk(db, "first", id)).toMatchObject({
      results: [{ status: "done", output: "Answer 1" }],
    });
    expect(await remaining(db, "first", config)).toBe(2);
  } finally {
    await close();
  }
});

test("a routine report cannot be retried as a message, and no quota means no retry", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    const broken = {
      ...config,
      respond: () => Promise.resolve({ ok: false, error: "No answer" } as const),
    };
    await beginTalk(db, "first", hello, broken);
    const [agent] = await listAgents(db, "first");
    const [run] = await db.select().from(executions);
    const retry = { owner: "first", id: String(agent?.id), runId: String(run?.id) };
    expect((await retryTalk(db, retry, { ...config, personal: 0 })).ok).toBe(false);
    await db.update(executions).set({ scheduled: true });
    expect((await retryTalk(db, retry, config)).ok).toBe(false);
  } finally {
    await close();
  }
});

test("the same message in two agents is two messages", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig();
    await beginTalk(db, "first", hello, config);
    await beginTalk(db, "first", { ...hello, model: "Nilo" }, config);
    expect(heard).toHaveLength(2);
  } finally {
    await close();
  }
});

test("an agent that only shares the name of a model is not taken for it", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config } = createConfig();
    const mine = { ownerId: "first", name: "Lume", appearance: starter, time: "09:00" };
    await db.insert(agents).values({ ...mine, instructions: "Private", task: "Private" });
    await beginTalk(db, "first", hello, config);
    await db.update(agents).set({ name: "Renamed" }).where(eq(agents.model, "Lume"));
    await beginTalk(db, "first", hello, config);
    const found = await listAgents(db, "first");
    expect(found.map(({ name, model }) => [name, model])).toEqual([
      ["Renamed", "Lume"],
      ["Lume", null],
    ]);
  } finally {
    await close();
  }
});

test("a refusal by quota or by the agent limit leaves nothing behind", async () => {
  const { database: db, close } = await fixture();
  try {
    const empty = createConfig({ personal: 0 });
    expect((await beginTalk(db, "first", hello, empty.config)).ok).toBe(false);
    expect(await db.$count(agents)).toBe(0);

    const values = {
      ownerId: "first",
      appearance: starter,
      instructions: "x",
      task: "x",
      time: "09:00",
    };
    const full = Array.from({ length: MAX_AGENTS }, (_, index) => ({
      ...values,
      name: `A${index}`,
    }));
    await db.insert(agents).values(full);
    expect((await beginTalk(db, "first", hello, createConfig().config)).ok).toBe(false);
    expect(await db.$count(agents)).toBe(MAX_AGENTS);
    expect(await db.$count(executions)).toBe(0);
  } finally {
    await close();
  }
});

test("nobody reads, renews or continues the conversation of another account", async () => {
  const { database: db, close } = await fixture();
  try {
    const { config, heard } = createConfig();
    await beginTalk(db, "first", hello, config);
    const [agent] = await listAgents(db, "first");
    const id = String(agent?.id);
    const intruder = { owner: "second", id, message: "Tell me", scheduled: false };
    const replies = await Promise.all([
      readTalk(db, "second", id),
      renewTalk(db, "second", id),
      execute(db, intruder, config),
    ]);
    expect(replies.map(({ ok }) => ok)).toEqual([false, false, false]);
    expect(heard).toHaveLength(1);

    await db.update(user).set({ banned: true }).where(eq(user.id, "second"));
    expect((await beginTalk(db, "second", hello, config)).ok).toBe(false);
  } finally {
    await close();
  }
});

test("messages must exist and models must be known", () => {
  const id = crypto.randomUUID();
  const said = { action: "say", id, message: "Hi", messageId: id };
  const begun = { action: "begin", model: "Lume", message: "Hi", messageId: id };
  expect([said, begun].every((command) => talkCommand.safeParse(command).success)).toBe(true);

  const refused = [
    { ...said, message: "   " },
    { ...said, id: "1" },
    { ...said, messageId: undefined },
    { ...said, messageId: "1" },
    { ...begun, model: "Other" },
    { ...begun, message: "a".repeat(2401) },
    { action: "read", id, owner: "first" },
  ];
  expect(refused.filter((command) => talkCommand.safeParse(command).success)).toEqual([]);
});
