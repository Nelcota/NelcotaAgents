import { and, asc, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";

import type { Database } from "../database/client.server";
import { agents, attachments, executions } from "../database/schema/agents";
import type { Attachment } from "./attachment";
import { type Reply, stopped } from "./model";
import { remaining } from "./quota.server";
import { missing, owned, runningIn, toResult, type Tx } from "./repository.server";

const SHOWN_TURNS = 40;
const REMEMBERED_TURNS = 6;
const REMEMBERED_PHOTOS = 4;
const REMEMBERED_TEXT = 80000;

type Talking = Pick<typeof agents.$inferSelect, "id" | "talkSince">;

// Routines run on their own, so their reports never enter the conversation.
function inConversation({ id, talkSince }: Talking) {
  return and(
    eq(executions.agentId, id),
    eq(executions.scheduled, false),
    gte(executions.started, talkSince),
  );
}

export async function filesOf(db: Database | Tx, runs: string[]) {
  if (runs.length === 0) {
    return [];
  }

  return db
    .select({
      runId: attachments.executionId,
      kind: attachments.kind,
      name: attachments.name,
      content: attachments.content,
    })
    .from(attachments)
    .where(inArray(attachments.executionId, runs))
    .orderBy(asc(attachments.position));
}

type Kept = Pick<Attachment, "kind" | "content">;

// Every file goes again with each question, so only the newest ones fit.
function createBudget() {
  let photos = REMEMBERED_PHOTOS;
  let text = REMEMBERED_TEXT;

  return function fits({ kind, content }: Kept) {
    if (kind === "photo") {
      photos -= 1;

      return photos >= 0;
    }

    text -= content.length;

    return text >= 0;
  };
}

export async function recentTurns(tx: Tx, agent: Talking) {
  const rows = await tx
    .select({ id: executions.id, question: executions.prompt, answer: executions.output })
    .from(executions)
    .where(
      and(inConversation(agent), eq(executions.status, "done"), ne(executions.output, stopped)),
    )
    .orderBy(desc(executions.started))
    .limit(REMEMBERED_TURNS);
  const sent = await filesOf(
    tx,
    rows.map(({ id }) => id),
  );
  const fits = createBudget();

  return rows
    .map(({ id, question, answer }) => {
      const files = sent.filter((file) => file.runId === id && fits(file));

      return files.length === 0 ? { question, answer } : { question, answer, files };
    })
    .toReversed();
}

async function enclosuresOf(db: Database, runs: string[]) {
  if (runs.length === 0) {
    return [];
  }

  return db
    .select({
      runId: attachments.executionId,
      kind: attachments.kind,
      name: attachments.name,
      preview: attachments.preview,
    })
    .from(attachments)
    .where(inArray(attachments.executionId, runs))
    .orderBy(asc(attachments.position));
}

async function lastRoutine(db: Database, id: string) {
  const [run] = await db
    .select()
    .from(executions)
    .where(and(eq(executions.agentId, id), eq(executions.scheduled, true)))
    .orderBy(desc(executions.started))
    .limit(1);
  if (run === undefined) {
    return undefined;
  }

  const { started, status } = toResult(run);

  return { started, status };
}

export async function readTalk(db: Database, owner: string, id: string): Promise<Reply> {
  const [agent] = await db
    .select({ id: agents.id, talkSince: agents.talkSince, nextAt: agents.nextAt })
    .from(agents)
    .where(owned(owner, id));
  if (agent === undefined) {
    return missing;
  }

  const [rows, available, routine] = await Promise.all([
    db
      .select()
      .from(executions)
      .where(inConversation(agent))
      .orderBy(desc(executions.started))
      .limit(SHOWN_TURNS),
    remaining(db, owner),
    lastRoutine(db, id),
  ]);
  const enclosures = await enclosuresOf(
    db,
    rows.map((row) => row.id),
  );
  const results = rows.toReversed().map((row) => {
    const files = enclosures
      .filter(({ runId }) => runId === row.id)
      .map(({ kind, name, preview }) => ({ kind, name, preview }));

    return files.length === 0 ? toResult(row) : { ...toResult(row), files };
  });

  return {
    ok: true,
    id,
    results,
    available,
    routine,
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
