import { and, desc, eq, sql } from "drizzle-orm";

import type { Database } from "../database/client.server";
import { agents, executions } from "../database/schema/agents";
import { user } from "../database/schema/auth";
import { asFlower } from "./flower/stored";
import {
  type Command,
  type Definition,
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

// Resolve local wall time in PostgreSQL, including weekends and month boundaries.
export function nextTime({ rhythm, time }: Pick<Definition, "rhythm" | "time">, paused = false) {
  if (paused || rhythm === "manual") {
    return null;
  }

  const lastDay = { daily: 7, weekdays: 5, monday: 1 };

  return sql`(select min(slot) from (
    select ((now() at time zone 'America/Sao_Paulo')::date + n + ${time}::time)
      at time zone 'America/Sao_Paulo' as slot
    from generate_series(0,7) as days(n)
  ) schedule where slot > now() and extract(isodow from slot at time zone 'America/Sao_Paulo')
    <= ${lastDay[rhythm]}::int)`;
}

export async function listAgents(db: Database, owner: string): Promise<Profile[]> {
  const rows = await db
    .select()
    .from(agents)
    .where(eq(agents.ownerId, owner))
    .orderBy(desc(agents.createdAt))
    .limit(MAX_AGENTS);

  return rows.map(({ id, name, appearance, instructions, task, rhythm, time, paused, nextAt }) => ({
    id,
    name,
    appearance: asFlower(appearance),
    instructions,
    task,
    rhythm,
    time,
    paused,
    nextAt: nextAt?.toISOString() ?? null,
  }));
}

export async function saveAgent(
  db: Database,
  owner: string,
  command: Extract<Command, { action: "save" }>,
): Promise<Reply> {
  const { id, values } = command;

  return db.transaction(async (tx) => {
    if (id !== undefined) {
      const [existing] = await tx.select().from(agents).where(owned(owner, id)).for("update");
      if (existing === undefined) {
        return missing;
      }

      const paused = values.rhythm !== "manual" && existing.paused;
      const unchanged = existing.rhythm === values.rhythm && existing.time === values.time;
      const nextAt = unchanged ? existing.nextAt : nextTime(values, paused);
      await tx
        .update(agents)
        .set({ ...values, paused, nextAt })
        .where(owned(owner, id));

      return { ok: true, id };
    }

    await tx.select({ id: user.id }).from(user).where(eq(user.id, owner)).for("update");
    if ((await tx.$count(agents, eq(agents.ownerId, owner))) >= MAX_AGENTS) {
      return { ok: false, error: `Você já tem ${MAX_AGENTS} agentes.` };
    }

    const [added] = await tx
      .insert(agents)
      .values({ ...values, ownerId: owner, nextAt: nextTime(values) })
      .returning({ id: agents.id });
    if (added === undefined) {
      return missing;
    }

    return { ok: true, id: added.id };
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
    if (agent === undefined || agent.rhythm === "manual") {
      return missing;
    }

    await tx
      .update(agents)
      .set({ paused, nextAt: nextTime(agent, paused) })
      .where(owned(owner, id));

    return { ok: true, id };
  });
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
  const results = rows.map(({ id: runId, prompt, scheduled, status, started, output }): Result => {
    const expired = status === "running" && Date.now() - started.getTime() > RUN_EXPIRY_MS;

    return {
      id: runId,
      prompt,
      scheduled,
      started: started.toISOString(),
      status: expired ? "failed" : status,
      output: expired ? "Execução interrompida. Tente novamente." : output,
    };
  });

  return {
    ok: true,
    id,
    results,
    available: await remaining(db, owner),
    nextAt: agent.nextAt?.toISOString() ?? null,
  };
}

export async function removeAgent(db: Database, owner: string, id: string): Promise<Reply> {
  const [deleted] = await db.delete(agents).where(owned(owner, id)).returning({ id: agents.id });

  return deleted !== undefined ? { ok: true, id } : missing;
}
