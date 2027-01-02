import { and, eq, inArray, sql } from "drizzle-orm";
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

// The same day, in the same format, for a moment that has passed. Swedish dates are ISO dates.
export function dayIn(moment: Date) {
  return moment.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}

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

// Returns the day that was charged, because an answer can arrive after midnight.
export async function reserve(tx: Tx, owner: string, config: typeof limits) {
  // Hold this lock only until the job is registered, before the network request.
  await holdQuota(tx);
  if ((await remaining(tx, owner, config)) === 0) {
    return undefined;
  }

  const personal = `user:${owner}`;
  const [charged] = await tx
    .insert(usage)
    .values([
      { day: quotaDay, bucket: "project", count: 1 },
      { day: quotaDay, bucket: personal, count: 1 },
    ])
    .onConflictDoUpdate({
      target: [usage.day, usage.bucket],
      set: { count: sql`${usage.count}+1` },
    })
    .returning({ day: usage.day });

  return charged?.day;
}

// A question without an answer costs nothing.
export async function giveBack(db: Database | Tx, owner: string, day: string) {
  await db
    .update(usage)
    .set({ count: sql`greatest(${usage.count}-1, 0)` })
    .where(and(eq(usage.day, day), inArray(usage.bucket, ["project", `user:${owner}`])));
}
