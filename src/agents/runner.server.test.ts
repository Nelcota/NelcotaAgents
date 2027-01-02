import { expect, test } from "bun:test";
import { ok } from "node:assert/strict";

import { eq } from "drizzle-orm";

import type { Database } from "../database/client.server";
import { agents, executions } from "../database/schema/agents";
import { user } from "../database/schema/auth";
import { createTestDatabase } from "../database/test-database";
import { flower } from "./flower/design";
import { remaining } from "./quota.server";
import { changeSchedule, history, listAgents, removeAgent, saveAgent } from "./repository.server";
import { execute, rehearse, runDue } from "./runner.server";

const values = {
  name: "Lua",
  instructions: "Seja gentil",
  task: "Dê uma ideia",
  appearance: flower,
  days: [1],
  time: "10:30",
};
const config = {
  key: "local-test",
  personal: 2,
  project: 3,
  respond: () => Promise.resolve({ ok: true, answer: "Ideia", truncated: false } as const),
};

async function create(db: Database, owner: string) {
  const reply = await saveAgent(db, owner, { action: "save", values });
  if (!reply.ok) {
    throw new Error(reply.error);
  }

  return { id: reply.id, owner, message: "", scheduled: false };
}

async function fixture() {
  const context = await createTestDatabase();
  await context.database
    .insert(user)
    .values(["first", "second"].map((id) => ({ id, email: id + "@example.org", name: id })));

  return context;
}

test("schedule respects ownership, pause, local weekdays and exclusive claims", async () => {
  const { database: db, close } = await fixture();
  try {
    const job = await create(db, "first");
    const { id } = job;
    expect(await listAgents(db, "second")).toHaveLength(0);
    expect((await history(db, "second", id)).ok).toBe(false);
    expect((await changeSchedule(db, "second", id, true)).ok).toBe(false);
    expect((await saveAgent(db, "second", { action: "save", values, id })).ok).toBe(false);
    expect((await removeAgent(db, "second", id)).ok).toBe(false);
    expect((await execute(db, { ...job, owner: "second" }, config)).ok).toBe(false);
    await changeSchedule(db, "first", id, true);
    expect((await listAgents(db, "first"))[0]?.nextAt).toBeNull();
    await changeSchedule(db, "first", id, false);
    const [agent] = await listAgents(db, "first");
    const slot = new Date(String(agent?.nextAt));
    expect(slot.getUTCDay()).toBe(1);
    expect(slot.toISOString()).toContain("T13:30:00");
    await db
      .update(agents)
      .set({ nextAt: new Date(0) })
      .where(eq(agents.id, id));
    await Promise.all([runDue(db, config), runDue(db, config)]);
    const reply = await history(db, "first", id);
    expect(reply).toMatchObject({
      ok: true,
      results: [{ status: "done", scheduled: true, prompt: values.task, output: "Ideia" }],
    });
    expect(await db.$count(executions)).toBe(1);
    await removeAgent(db, "first", id);
    expect(await db.$count(executions)).toBe(0);
  } finally {
    await close();
  }
});

test("a manual run returns the exact record it created, whether it works or fails", async () => {
  const { database: db, close } = await fixture();
  try {
    const job = await create(db, "first");
    const refusal = { ok: false, error: "Sem resposta" } as const;
    const failing = { ...config, respond: () => Promise.resolve(refusal) };
    const reply = await execute(db, job, failing);
    const [record] = await db.select().from(executions);

    expect(reply).toEqual({ ok: true, id: job.id, runId: String(record?.id) });
    expect(record).toMatchObject({ status: "failed", output: refusal.error });
  } finally {
    await close();
  }
});

test("an answer that failed costs nothing, in a conversation, a routine or a rehearsal", async () => {
  const { database: db, close } = await fixture();
  try {
    const job = await create(db, "first");
    const refusal = { ok: false, error: "Sem resposta" } as const;
    const failing = { ...config, respond: () => Promise.resolve(refusal) };
    await execute(db, job, failing);
    await db
      .update(agents)
      .set({ nextAt: new Date(0) })
      .where(eq(agents.id, job.id));
    await runDue(db, failing);
    const draft = { name: "Lua", instructions: "Seja breve", task: "Dê uma ideia" };
    expect(await rehearse(db, "first", draft, failing)).toEqual({ ...refusal, available: 2 });
    expect(await remaining(db, "first", config)).toBe(2);
    expect(await remaining(db, "second", config)).toBe(2);
  } finally {
    await close();
  }
});

test("saving a new agent again finds it, keeps the last text and never touches another account", async () => {
  const { database: db, close } = await fixture();
  try {
    const newId = crypto.randomUUID();
    const save = { action: "save", newId, values } as const;
    const replies = await Promise.all([1, 2].map(() => saveAgent(db, "first", save)));
    expect(replies).toEqual([
      { ok: true, id: newId },
      { ok: true, id: newId },
    ]);
    await saveAgent(db, "first", { ...save, values: { ...values, name: "Sol" } });
    expect((await listAgents(db, "first")).map(({ name }) => name)).toEqual(["Sol"]);
    expect((await saveAgent(db, "second", save)).ok).toBe(false);
    expect(await listAgents(db, "second")).toHaveLength(0);
  } finally {
    await close();
  }
});

test("manual and automatic jobs share quotas across deletions and concurrent attempts", async () => {
  const { database: db, close } = await fixture();
  try {
    const job = await create(db, "first");
    const other = await create(db, "second");
    await db
      .update(agents)
      .set({ nextAt: new Date(0) })
      .where(eq(agents.id, job.id));
    await runDue(db, config);
    await removeAgent(db, "first", job.id);
    const pair = await Promise.all([create(db, "first"), create(db, "first")]);
    const attempts = await Promise.all(pair.map((item) => execute(db, item, config)));
    expect(attempts.filter((item) => item.ok)).toHaveLength(1);
    expect(await remaining(db, "first", config)).toBe(0);
    expect(await remaining(db, "second", config)).toBe(1);
    await db.update(user).set({ banned: true }).where(eq(user.id, "second"));
    expect((await execute(db, other, config)).ok).toBe(false);
    await db.update(user).set({ banned: false }).where(eq(user.id, "second"));
    expect((await execute(db, other, config)).ok).toBe(true);
    expect((await execute(db, other, config)).ok).toBe(false);
  } finally {
    await close();
  }
});

test("legacy appearances display as flowers without writing to the agent or changing its schedule", async () => {
  const { database: db, close } = await fixture();
  try {
    const { id } = await create(db, "first");
    const [before] = await listAgents(db, "first");
    ok(before !== undefined, "Missing test agent");

    expect(before.appearance).toEqual(values.appearance);
    const appearance = {
      body: "plush",
      shape: "round",
      muzzle: "teddy",
      ears: "pup",
      mood: "dreamy",
      ornament: "crown",
      patch: "star",
      fur: "#70de94",
      cheeks: "#f573ad",
      trim: "#deabff",
    } as const;
    await db.update(agents).set({ appearance }).where(eq(agents.id, id));
    const [after] = await listAgents(db, "first");
    expect(after).toEqual({
      ...before,
      appearance: {
        ...flower,
        fur: appearance.fur,
        hat: "crown",
        extra: "star",
        colors: { crown: appearance.trim, star: appearance.trim },
      },
    });
    const [stored] = await db.select().from(agents).where(eq(agents.id, id));
    expect(stored?.appearance).toEqual(appearance);
    const custom = {
      ...flower,
      fur: "#abcdef",
      fabric: "#221144",
      hat: "cap",
      extra: "bow",
      eyewear: "round",
      audio: "headphones",
      colors: { round: "#ddefab", headphones: "#441124", bow: "#892aa5", cap: "#d19004" },
    } as const;
    const saved = await saveAgent(db, "first", {
      action: "save",
      id,
      values: { ...values, appearance: custom },
    });
    expect(saved.ok).toBe(true);
    const [updated] = await listAgents(db, "first");
    expect(updated?.appearance).toEqual(custom);
    expect(updated?.nextAt).toBe(before.nextAt);
  } finally {
    await close();
  }
});

test("a routine runs only on the chosen days and stops when none is left", async () => {
  const { database: db, close } = await fixture();
  try {
    const { id } = await create(db, "first");
    const save = (days: number[]) =>
      saveAgent(db, "first", { action: "save", id, values: { ...values, days } });

    await save([6, 7]);
    const [weekend] = await listAgents(db, "first");
    expect([0, 6]).toContain(new Date(String(weekend?.nextAt)).getUTCDay());

    await changeSchedule(db, "first", id, true);
    await save([]);
    expect((await listAgents(db, "first"))[0]).toMatchObject({
      days: [],
      nextAt: null,
      paused: false,
    });
    expect((await changeSchedule(db, "first", id, true)).ok).toBe(false);
    await expect(
      Promise.resolve(
        db
          .update(agents)
          .set({ days: [8] })
          .where(eq(agents.id, id)),
      ),
    ).rejects.toThrow();
  } finally {
    await close();
  }
});

test("the list tells when the most recent run failed or never finished", async () => {
  const { database: db, close } = await fixture();
  try {
    const { id } = await create(db, "first");
    const other = await create(db, "first");
    const run = { agentId: id, prompt: "Plan", scheduled: true };
    const failed = async () =>
      (await listAgents(db, "first")).filter((agent) => agent.failed).map((agent) => agent.id);

    expect(await failed()).toEqual([]);
    await db.insert(executions).values({ ...run, status: "failed", started: new Date(1000) });
    expect(await failed()).toEqual([id]);
    await db.insert(executions).values({ ...run, status: "done", started: new Date(2000) });
    expect(await failed()).toEqual([]);
    await db.insert(executions).values({ ...run, status: "running", started: new Date(3000) });
    expect(await failed()).toEqual([id]);
    await db.insert(executions).values({ ...run, status: "running" });
    expect(await failed()).toEqual([]);
    expect(other.id).not.toBe(id);
  } finally {
    await close();
  }
});

test("a rehearsal answers an unsaved draft, spends the quota and leaves no history", async () => {
  const { database: db, close } = await fixture();
  try {
    const draft = { name: "Lua", instructions: "Seja breve", task: "Dê uma ideia" };
    const asked: unknown[] = [];
    const listening = {
      ...config,
      respond: (prompt: { question: string }, _key: string, _send: unknown, persona?: string) => {
        asked.push(prompt.question, persona);

        return config.respond();
      },
    };

    expect(await rehearse(db, "first", draft, listening)).toEqual({
      ok: true,
      answer: "Ideia",
      available: 1,
    });
    expect(asked[0]).toBe(draft.task);
    expect(asked[1]).toContain(draft.instructions);
    expect(await db.$count(agents)).toBe(0);
    expect(await db.$count(executions)).toBe(0);

    await rehearse(db, "first", draft, config);
    expect(await rehearse(db, "first", draft, config)).toMatchObject({ ok: false, available: 0 });
    await db.update(user).set({ banned: true }).where(eq(user.id, "second"));
    expect((await rehearse(db, "second", draft, config)).ok).toBe(false);
    expect(await remaining(db, "second", config)).toBe(1);
  } finally {
    await close();
  }
});
