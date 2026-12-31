import { and, desc, eq, gte, sql } from "drizzle-orm";

import type { Database } from "../database/client.server";
import { agents, executions } from "../database/schema/agents";
import type { Reply } from "./model";
import { remaining } from "./quota.server";
import { missing, owned, runningIn, toResult, type Tx } from "./repository.server";

const SHOWN_TURNS = 40;
const REMEMBERED_TURNS = 6;

type Talking = Pick<typeof agents.$inferSelect, "id" | "talkSince">;

// Routines run on their own, so their reports never enter the conversation.
function inConversation({ id, talkSince }: Talking) {
  return and(
    eq(executions.agentId, id),
    eq(executions.scheduled, false),
    gte(executions.started, talkSince),
  );
}

export async function recentTurns(tx: Tx, agent: Talking) {
  const rows = await tx
    .select({ question: executions.prompt, answer: executions.output })
    .from(executions)
    .where(and(inConversation(agent), eq(executions.status, "done")))
    .orderBy(desc(executions.started))
    .limit(REMEMBERED_TURNS);

  return rows.toReversed();
}

export async function readTalk(db: Database, owner: string, id: string): Promise<Reply> {
  const [agent] = await db
    .select({ id: agents.id, talkSince: agents.talkSince, nextAt: agents.nextAt })
    .from(agents)
    .where(owned(owner, id));
  if (agent === undefined) {
    return missing;
  }

  const [rows, available] = await Promise.all([
    db
      .select()
      .from(executions)
      .where(inConversation(agent))
      .orderBy(desc(executions.started))
      .limit(SHOWN_TURNS),
    remaining(db, owner),
  ]);

  return {
    ok: true,
    id,
    results: rows.toReversed().map(toResult),
    available,
    nextAt: agent.nextAt?.toISOString() ?? null,
  };
}

// The earlier exchanges stay in the history. Only the conversation starts over.
export async function renewTalk(db: Database, owner: string, id: string): Promise<Reply> {
  return db.transaction(async (tx) => {
    const [agent] = await tx.select().from(agents).where(owned(owner, id)).for("update");
    if (agent === undefined) {
      return missing;
    }

    if ((await tx.$count(executions, runningIn(id))) > 0) {
      return { ok: false, error: "Espere a resposta antes de começar outra conversa." };
    }

    await tx
      .update(agents)
      .set({ talkSince: sql`clock_timestamp()` })
      .where(owned(owner, id));

    return { ok: true, id, results: [] };
  });
}
