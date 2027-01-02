import { and, desc, eq, getTableColumns, gt, sql } from "drizzle-orm";

import type { Database } from "../database/client.server";
import { agents, executions } from "../database/schema/agents";
import { user } from "../database/schema/auth";
import { readLook } from "./flower/stored";
import {
  type Command,
  type Definition,
  interrupted,
  MAX_AGENTS,
  type Profile,
  type Reply,
  type Result,
  RUN_EXPIRY_MS,
} from "./model";
import { remaining } from "./quota.server";

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export const missing = { ok: false, error: "Agente não encontrado." } as const;

export function owned(owner: string, id: string) {
  return and(eq(agents.ownerId, owner), eq(agents.id, id));
}

export function runningIn(id: string) {
  return and(
    eq(executions.agentId, id),
    eq(executions.status, "running"),
    gt(executions.started, new Date(Date.now() - RUN_EXPIRY_MS)),
  );
}

// Resolve local wall time in PostgreSQL, including weekends and month boundaries.
export function nextTime({ days, time }: Pick<Definition, "days" | "time">, paused = false) {
  if (paused || days.length === 0) {
    return null;
  }

  return sql`(select min(slot) from (
    select ((now() at time zone 'America/Sao_Paulo')::date + n + ${time}::time)
      at time zone 'America/Sao_Paulo' as slot
    from generate_series(0,7) as ahead(n)
  ) schedule where slot > now() and extract(isodow from slot at time zone 'America/Sao_Paulo')
    = any(${sql.param(days)}::int[]))`;
}

// Same reading as the history: a run that never finished counts as a failure.
const lastRunFailed = sql<boolean>`coalesce((
  select status = 'failed'
    or (status = 'running' and started < now() - make_interval(secs => ${RUN_EXPIRY_MS / 1000}))
  from ${executions} where agent_id = "agent"."id"
  order by started desc limit 1
), false)`;

export async function listAgents(db: Database, owner: string): Promise<Profile[]> {
  const rows = await db
    .select({ ...getTableColumns(agents), failed: lastRunFailed })
    .from(agents)
    .where(eq(agents.ownerId, owner))
    .orderBy(desc(agents.createdAt))
    .limit(MAX_AGENTS);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    appearance: readLook(row.appearance),
    instructions: row.instructions,
    task: row.task,
    days: row.days,
    time: row.time,
    paused: row.paused,
    nextAt: row.nextAt?.toISOString() ?? null,
    failed: row.failed,
    model: row.model,
  }));
}

// Holding the account row keeps two requests from passing the limit together.
export async function addAgent(
  tx: Tx,
  owner: string,
  values: Definition & { model?: string; id?: string | undefined },
): Promise<Reply> {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, owner)).for("update");
  if ((await tx.$count(agents, eq(agents.ownerId, owner))) >= MAX_AGENTS) {
    return { ok: false, error: `Você já tem ${MAX_AGENTS} agentes.` };
  }

  const [added] = await tx
    .insert(agents)
    .values({ ...values, ownerId: owner, nextAt: nextTime(values) })
    .onConflictDoNothing({ target: agents.id })
    .returning({ id: agents.id });

  return added === undefined ? missing : { ok: true, id: added.id };
}

export async function saveAgent(
  db: Database,
  owner: string,
  command: Extract<Command, { action: "save" }>,
): Promise<Reply> {
  const { newId, values } = command;
  const id = command.id ?? newId;

  return db.transaction(async (tx) => {
    // Two requests for the same new agent wait here, and the second one finds it.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, owner)).for("update");
    const [existing] =
      id === undefined ? [] : await tx.select().from(agents).where(owned(owner, id)).for("update");
    if (existing === undefined && command.id !== undefined) {
      return missing;
    }

    if (existing !== undefined) {
      const paused = values.days.length > 0 && existing.paused;
      const unchanged =
        existing.days.join() === values.days.join() && existing.time === values.time;
      const nextAt = unchanged ? existing.nextAt : nextTime(values, paused);
      await tx
        .update(agents)
        .set({ ...values, paused, nextAt })
        .where(owned(owner, existing.id));

      return { ok: true, id: existing.id };
    }

    return addAgent(tx, owner, { ...values, id: newId });
  });
}

export async function changeSchedule(
  db: Database,
  owner: string,
  id: string,
  paused: boolean,
): Promise<Reply> {
  return db.transaction(async (tx) => {
    const [agent] = await tx.select().from(agents).where(owned(owner, id)).for("update");
    if (agent === undefined || agent.days.length === 0) {
      return missing;
    }

    await tx
      .update(agents)
      .set({ paused, nextAt: nextTime(agent, paused) })
      .where(owned(owner, id));

    return { ok: true, id };
  });
}

type Run = typeof executions.$inferSelect;

export function toResult({ id, prompt, scheduled, status, started, output }: Run): Result {
  const expired = status === "running" && Date.now() - started.getTime() > RUN_EXPIRY_MS;

  return {
    id,
    prompt,
    scheduled,
    started: started.toISOString(),
    status: expired ? "failed" : status,
    output: expired ? interrupted : output,
  };
}

export async function history(db: Database, owner: string, id: string): Promise<Reply> {
  const [agent] = await db.select({ nextAt: agents.nextAt }).from(agents).where(owned(owner, id));
  if (agent === undefined) {
    return missing;
  }

  const rows = await db
    .select()
    .from(executions)
    .where(eq(executions.agentId, id))
    .orderBy(desc(executions.started))
    .limit(20);

  return {
    ok: true,
    id,
    results: rows.map(toResult),
    available: await remaining(db, owner),
    nextAt: agent.nextAt?.toISOString() ?? null,
  };
}

export async function removeAgent(db: Database, owner: string, id: string): Promise<Reply> {
  const [deleted] = await db.delete(agents).where(owned(owner, id)).returning({ id: agents.id });

  return deleted !== undefined ? { ok: true, id } : missing;
}
