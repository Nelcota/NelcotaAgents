import { and, asc, count, desc, eq, exists, gt, lte, sql } from "drizzle-orm";

import { complete } from "../assistant/deepseek.server";
import type { Database } from "../database/client.server";
import { agents, attachments, executions } from "../database/schema/agents";
import { user } from "../database/schema/auth";
import type { Attachment } from "./attachment";
import { filesOf, recentTurns } from "./conversation.server";
import { startedAt, writing } from "./live.server";
import { type Draft, interrupted, type Rehearsal, type Reply, type Speech, stopped } from "./model";
import { presets } from "./presets";
import { dayIn, giveBack, holdQuota, limits, quotaError, remaining, reserve } from "./quota.server";
import { addAgent, missing, nextTime, owned, runningIn, type Tx } from "./repository.server";

const defaultConfig = {
  ...limits,
  key: process.env.DEEPSEEK_API_KEY?.trim(),
  respond: complete,
};
type Config = typeof defaultConfig;
// Follows an answer while it is written.
export type Listener = {
  begin: (run: { id: string; runId: string; started: Date }) => void;
  write: (text: string) => void;
};
type Heard = { listener?: Listener };
type Job = Heard & {
  owner: string;
  id: string;
  message: string;
  scheduled: boolean;
  messageId?: string;
  files?: readonly Attachment[] | undefined;
};
type Agent = typeof agents.$inferSelect;
type Work = {
  ok: true;
  owner: string;
  day: string;
  started: Date;
  id: string;
  runId: string;
  question: string;
  files: Pick<Attachment, "kind" | "name" | "content">[];
  history: Awaited<ReturnType<typeof recentTurns>>;
  persona: string;
};
type Refusal = { ok: false; error: string };
// This message already has a run, so there is nothing to ask or to charge.
type Repeated = { ok: true; id: string; runId: string; question?: never };
type Claim = Work | Repeated | Refusal;

const MAX_FAILED_UPLOADS = 10;
const occupied = { ok: false, error: "Já existe uma execução em andamento." } as const;

const alone = "Execute a tarefa de forma independente. Entregue o resultado em texto";
const talking =
  "Converse com a pessoa e use o que ela já contou. Entregue o que ela pedir em texto e só pergunte o que for indispensável";

function personaOf({ name, instructions }: Pick<Draft, "name" | "instructions">, manner = alone) {
  const today = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return `Você é ${name}. Hoje é ${today}. ${manner}, sem alegar ações externas.\n${instructions}`;
}

async function isActive(tx: Tx, owner: string) {
  const [actor] = await tx.select({ banned: user.banned }).from(user).where(eq(user.id, owner));

  return actor !== undefined && actor.banned !== true;
}

async function findRepeated(tx: Tx, { id, messageId }: Job): Promise<Repeated | undefined> {
  if (messageId === undefined) {
    return undefined;
  }

  const [run] = await tx
    .select({ runId: executions.id })
    .from(executions)
    .where(and(eq(executions.agentId, id), eq(executions.messageId, messageId)));

  return run === undefined ? undefined : { ok: true, id, runId: run.runId };
}

async function claim(tx: Tx, job: Job, config: Config): Promise<Claim> {
  const where = owned(job.owner, job.id);
  const [agent] = await tx.select().from(agents).where(where).for("update");
  if (agent === undefined) {
    return missing;
  }

  if (!(await isActive(tx, job.owner))) {
    return missing;
  }

  const repeated = await findRepeated(tx, job);
  if (repeated !== undefined) {
    return repeated;
  }

  if ((await tx.$count(executions, runningIn(job.id))) > 0) {
    return occupied;
  }

  if (job.scheduled) {
    if (agent.paused || agent.nextAt === null || agent.nextAt.getTime() > Date.now()) {
      return missing;
    }

    await tx
      .update(agents)
      .set({ nextAt: nextTime(agent) })
      .where(where);
  }

  return start(tx, job, config, agent);
}

// Failures are free, but the files of each one are kept so it can be asked again.
async function hasTooManyFailures(tx: Tx, owner: string) {
  const sent = exists(
    tx.select().from(attachments).where(eq(attachments.executionId, executions.id)),
  );
  const [failures] = await tx
    .select({ count: count() })
    .from(executions)
    .innerJoin(agents, eq(agents.id, executions.agentId))
    .where(
      and(
        eq(agents.ownerId, owner),
        eq(executions.status, "failed"),
        gt(executions.started, sql`now() - interval '1 day'`),
        sent,
      ),
    );

  return (failures?.count ?? 0) >= MAX_FAILED_UPLOADS;
}

async function start(tx: Tx, job: Job, config: Config, agent: Agent): Promise<Claim> {
  if (job.files?.[0] !== undefined && (await hasTooManyFailures(tx, job.owner))) {
    return { ok: false, error: "Muitos envios de arquivo falharam hoje. Tente de novo amanhã." };
  }

  const day = await reserve(tx, job.owner, config);
  if (day === undefined && !job.scheduled) {
    return { ok: false, error: quotaError };
  }

  return record(tx, job, agent, day);
}

async function record(tx: Tx, job: Job, agent: Agent, day: string | undefined): Promise<Claim> {
  const allowed = day !== undefined;
  const question = job.message === "" ? agent.task : job.message;
  const history = job.scheduled ? [] : await recentTurns(tx, agent);
  const [run] = await tx
    .insert(executions)
    .values({
      agentId: agent.id,
      messageId: job.messageId,
      prompt: question,
      scheduled: job.scheduled,
      // The default is the start of the transaction, which may have waited for a new conversation.
      started: sql`clock_timestamp()`,
      status: allowed ? "running" : "failed",
      output: allowed ? "" : quotaError,
    })
    .returning({ id: executions.id, started: executions.started });
  if (!allowed || run === undefined) {
    return { ok: false, error: quotaError };
  }

  const files = [...(job.files ?? [])];
  if (files.length > 0) {
    await tx
      .insert(attachments)
      .values(files.map((file, position) => ({ ...file, executionId: run.id, position })));
  }

  const persona = personaOf(agent, job.scheduled ? alone : talking);

  return {
    ok: true,
    owner: job.owner,
    day,
    started: run.started,
    id: agent.id,
    runId: run.id,
    question,
    files,
    history,
    persona,
  };
}

type Retry = Omit<Extract<Speech, { action: "retry" }>, "action"> & { owner: string };

function isAnswered({ status, output }: typeof executions.$inferSelect) {
  return status === "done" && output !== stopped;
}

// The same run starts again, so the conversation keeps a single copy of the question.
async function claimRetry(tx: Tx, { owner, id, runId }: Retry, config: Config): Promise<Claim> {
  const [agent] = await tx.select().from(agents).where(owned(owner, id)).for("update");
  const [run] = await tx
    .select()
    .from(executions)
    .where(
      and(eq(executions.agentId, id), eq(executions.id, runId), eq(executions.scheduled, false)),
    )
    // An answer arriving now waits, so this attempt decides with the state it has just read.
    .for("update");
  if (agent === undefined || run === undefined || !(await isActive(tx, owner))) {
    return missing;
  }

  if (isAnswered(run)) {
    return { ok: true, id, runId };
  }

  // Also true for this same run, when its answer is still on the way.
  if ((await tx.$count(executions, runningIn(id))) > 0) {
    return occupied;
  }

  // An interrupted answer never returned its charge, which may belong to another day.
  if (run.status === "running") {
    await giveBack(tx, owner, dayIn(run.started));
    // Without a message left for today this is where it ends, and it must not be returned twice.
    await tx
      .update(executions)
      .set({ status: "failed", output: interrupted })
      .where(eq(executions.id, runId));
  }

  const day = await reserve(tx, owner, config);
  if (day === undefined) {
    return { ok: false, error: quotaError };
  }

  const history = await recentTurns(tx, agent);
  const files = await filesOf(tx, [runId]);
  const [again] = await tx
    .update(executions)
    .set({ status: "running", output: "", started: sql`clock_timestamp()` })
    .where(eq(executions.id, runId))
    .returning({ started: executions.started });
  if (again === undefined) {
    return missing;
  }

  const persona = personaOf(agent, talking);
  const { started } = again;

  return {
    ok: true,
    owner,
    day,
    started,
    id,
    runId,
    question: run.prompt,
    files,
    history,
    persona,
  };
}

type Begin = Omit<Extract<Speech, { action: "begin" }>, "action">;

// The first message turns a model into an agent. The quota comes first, so a refusal
// leaves no empty agent, and a repeated request finds the agent instead of adding another.
async function claimModel(tx: Tx, owner: string, begin: Begin, config: Config): Promise<Claim> {
  const preset = presets.find(({ name }) => name === begin.model);
  await tx.select({ id: user.id }).from(user).where(eq(user.id, owner)).for("update");
  if (preset === undefined || !(await isActive(tx, owner))) {
    return missing;
  }

  const { name, appearance, instructions, task } = preset;
  const [existing] = await tx
    .select({ id: agents.id })
    .from(agents)
    .where(and(eq(agents.ownerId, owner), eq(agents.model, name)))
    .orderBy(desc(agents.createdAt))
    .limit(1);
  const { message, messageId, files } = begin;
  const job = { owner, message, messageId, files, scheduled: false };
  if (existing !== undefined) {
    return claim(tx, { ...job, id: existing.id }, config);
  }

  await holdQuota(tx);
  if ((await remaining(tx, owner, config)) === 0) {
    return { ok: false, error: quotaError };
  }

  const values = { name, appearance, instructions, task, model: name, days: [], time: "09:00" };
  const added = await addAgent(tx, owner, values);
  if (!added.ok) {
    return added;
  }

  return claim(tx, { ...job, id: added.id }, config);
}

const unconfigured = {
  ok: false,
  error: "A IA da Nelcota ainda não foi configurada. Avise o administrador.",
} as const;
const cut = "\n\nA resposta atingiu o limite de tamanho.";

// Answers a draft that was never saved. An answer uses the daily quota and leaves no history.
export async function rehearse(
  db: Database,
  owner: string,
  draft: Draft,
  config = defaultConfig,
): Promise<Rehearsal> {
  if (config.key === undefined || config.key === "") {
    return unconfigured;
  }

  const day = await db.transaction(async (tx) =>
    (await isActive(tx, owner)) ? reserve(tx, owner, config) : undefined,
  );
  if (day === undefined) {
    return { ok: false, error: quotaError, available: await remaining(db, owner, config) };
  }

  const result = await config.respond(
    { question: draft.task, history: [] },
    config.key,
    fetch,
    personaOf(draft),
  );
  if (!result.ok) {
    await giveBack(db, owner, day);

    return { ok: false, error: result.error, available: await remaining(db, owner, config) };
  }

  const available = await remaining(db, owner, config);

  return { ok: true, answer: result.answer + (result.truncated ? cut : ""), available };
}

// What was written until the person stopped it is kept, and the message was spent.
function partOf(written: string) {
  const text = written.trim();

  return text === "" ? stopped : `${text}\n\n${stopped}`;
}

async function compose(work: Work, config: Config, key: string, listener: Listener | undefined) {
  const { question, files, history, persona, runId, started } = work;
  const input = files.length === 0 ? { question, history } : { question, files, history };
  if (listener === undefined) {
    return config.respond(input, key, fetch, persona);
  }

  const controller = new AbortController();
  let written = "";
  writing.set(runId, { started: started.toISOString(), controller });
  listener.begin(work);
  try {
    const { signal } = controller;
    const write = (text: string) => {
      written += text;
      listener.write(text);
    };

    const live = { signal, write };
    const result = await config.respond({ ...input, live }, key, fetch, persona);

    return signal.aborted
      ? ({ ok: true, answer: partOf(written), truncated: false } as const)
      : result;
  } finally {
    writing.delete(runId);
  }
}

type Setting = { config: Config; key: string; listener: Listener | undefined };

async function answer(db: Database, work: Claim, setting: Setting): Promise<Reply> {
  if (!work.ok || work.question === undefined) {
    return work;
  }

  const { owner, day, started, runId, id } = work;
  const result = await compose(work, setting.config, setting.key, setting.listener);
  const note = result.ok && result.truncated ? cut : "";
  await db.transaction(async (tx) => {
    const settled = await tx
      .update(executions)
      .set({
        status: result.ok ? "done" : "failed",
        output: result.ok ? result.answer + note : result.error,
      })
      .where(and(eq(executions.id, runId), eq(executions.status, "running"), startedAt(started)))
      .returning({ id: executions.id });
    if (!result.ok && settled.length > 0) {
      await giveBack(tx, owner, day);
    }
  });

  return { ok: true, id, runId };
}

export async function execute(db: Database, job: Job, config = defaultConfig): Promise<Reply> {
  const { key } = config;
  if (key === undefined || key === "") {
    return unconfigured;
  }

  const work = await db.transaction((tx) => claim(tx, job, config));

  return answer(db, work, { config, key, listener: job.listener });
}

export async function beginTalk(
  db: Database,
  owner: string,
  begin: Begin & Heard,
  config = defaultConfig,
): Promise<Reply> {
  const { key } = config;
  if (key === undefined || key === "") {
    return unconfigured;
  }

  const work = await db.transaction((tx) => claimModel(tx, owner, begin, config));

  return answer(db, work, { config, key, listener: begin.listener });
}

export async function retryTalk(
  db: Database,
  retry: Retry & Heard,
  config = defaultConfig,
): Promise<Reply> {
  const { key } = config;
  if (key === undefined || key === "") {
    return unconfigured;
  }

  const work = await db.transaction((tx) => claimRetry(tx, retry, config));

  return answer(db, work, { config, key, listener: retry.listener });
}

export async function runDue(db: Database, config = defaultConfig) {
  const due = await db
    .select({ id: agents.id, owner: agents.ownerId })
    .from(agents)
    .innerJoin(user, eq(user.id, agents.ownerId))
    .where(and(eq(user.banned, false), eq(agents.paused, false), lte(agents.nextAt, new Date())))
    .orderBy(asc(agents.nextAt))
    .limit(4);
  await Promise.all(
    due.map((agent) => execute(db, { ...agent, scheduled: true, message: "" }, config)),
  );
}
