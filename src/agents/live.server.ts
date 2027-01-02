import { and, eq, sql } from "drizzle-orm";

import type { Database } from "../database/client.server";
import { agents, executions } from "../database/schema/agents";
import { type Reply, stopped } from "./model";
import { missing, owned } from "./repository.server";

// The answers being written by this process, so the person can end one.
export const writing = new Map<string, { started: string; controller: AbortController }>();

// A run that took too long may have been tried again. Only its latest attempt writes the result.
// PostgreSQL keeps microseconds, which a JavaScript date drops.
export function startedAt(started: Date) {
  return eq(sql`date_trunc('milliseconds', ${executions.started})`, started.toISOString());
}

type Stop = { owner: string; id: string; runId: string; started: string };

export async function stopTalk(db: Database, { owner, id, runId, started }: Stop): Promise<Reply> {
  const own = and(
    eq(executions.id, runId),
    eq(executions.agentId, id),
    startedAt(new Date(started)),
  );
  const [run] = await db
    .select({ id: executions.id })
    .from(executions)
    .innerJoin(agents, eq(agents.id, executions.agentId))
    .where(and(own, eq(executions.scheduled, false), owned(owner, id)));
  if (run === undefined) {
    return missing;
  }

  const current = writing.get(runId);
  if (current?.started === started) {
    current.controller.abort();

    return { ok: true, id, runId };
  }

  // Another process is writing it. Its answer finds the run closed and changes nothing.
  await db
    .update(executions)
    .set({ status: "done", output: stopped })
    .where(and(own, eq(executions.status, "running")));

  return { ok: true, id, runId };
}
