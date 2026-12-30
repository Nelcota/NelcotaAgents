import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import type { Database } from "../database/client.server";
import { usage } from "../database/schema/agents";
import type { Tx } from "./repository.server";

const limit = z.coerce.number().int().min(0).max(100000);
export const quotaError = "Limite diário de execuções atingido. Tente amanhã.";
export const limits = {
  personal: limit.catch(10).parse(process.env.AGENT_DAILY_LIMIT),
  project: limit.catch(100).parse(process.env.AGENT_PROJECT_LIMIT),
};
export const quotaDay = sql`to_char(now() at time zone 'America/Sao_Paulo','YYYY-MM-DD')`;

export async function remaining(db: Database | Tx, owner: string, config = limits) {
  const personal = `user:${owner}`;
  const counts = await db
    .select()
    .from(usage)
    .where(and(eq(usage.day, quotaDay), sql`${usage.bucket} in ('project',${personal})`));
  const read = (bucket: string) => counts.find((row) => row.bucket === bucket)?.count ?? 0;

  return Math.max(0, Math.min(config.project - read("project"), config.personal - read(personal)));
}

// Released when the transaction ends, so nobody else can spend what was just checked.
export async function holdQuota(tx: Tx) {
  await tx.execute(sql`select pg_advisory_xact_lock(4723824)`);
}

export async function reserve(tx: Tx, owner: string, config: typeof limits) {
  // Hold this lock only until the job is registered, before the network request.
  await holdQuota(tx);
  if ((await remaining(tx, owner, config)) === 0) {
    return false;
  }

  const personal = `user:${owner}`;
  await tx
    .insert(usage)
    .values([
      { day: quotaDay, bucket: "project", count: 1 },
      { day: quotaDay, bucket: personal, count: 1 },
    ])
    .onConflictDoUpdate({
      target: [usage.day, usage.bucket],
      set: { count: sql`${usage.count}+1` },
    });

  return true;
}
