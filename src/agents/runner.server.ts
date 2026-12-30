import { and, asc, eq, gt, lte } from "drizzle-orm";

import { complete } from "../assistant/deepseek.server";
import type { Database } from "../database/client.server";
import { agents, executions } from "../database/schema/agents";
import { user } from "../database/schema/auth";
import { type Reply, RUN_EXPIRY_MS } from "./model";
import { limits, quotaError, reserve } from "./quota.server";
import { missing, nextTime, owned, type Tx } from "./repository.server";

const defaultConfig = {
  ...limits,
  key: process.env.DEEPSEEK_API_KEY?.trim(),
  respond: complete,
};
type Config = typeof defaultConfig;
type Job = { owner: string; id: string; message: string; scheduled: boolean };
type Claim =
  { ok: true; runId: string; question: string; persona: string } | { ok: false; error: string };

async function claim(tx: Tx, job: Job, config: Config): Promise<Claim> {
  const where = owned(job.owner, job.id);
  const [agent] = await tx.select().from(agents).where(where).for("update");
  if (agent === undefined) {
    return missing;
  }

  const [actor] = await tx.select({ banned: user.banned }).from(user).where(eq(user.id, job.owner));
  if (actor === undefined || actor.banned === true) {
    return missing;
  }

  const active = and(
    eq(executions.agentId, job.id),
    eq(executions.status, "running"),
    gt(executions.started, new Date(Date.now() - RUN_EXPIRY_MS)),
  );
  if ((await tx.$count(executions, active)) > 0) {
    return { ok: false, error: "Já existe uma execução em andamento." };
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

async function start(
  tx: Tx,
  job: Job,
  config: Config,
  agent: typeof agents.$inferSelect,
): Promise<Claim> {
  const question = job.message === "" ? agent.task : job.message;
  const allowed = await reserve(tx, job.owner, config);
  const error = quotaError;
  if (!allowed && !job.scheduled) {
    return { ok: false, error };
  }

  const [run] = await tx
    .insert(executions)
    .values({
      agentId: job.id,
      prompt: question,
      scheduled: job.scheduled,
      status: allowed ? "running" : "failed",
      output: allowed ? "" : error,
    })
    .returning({ id: executions.id });
  if (!allowed || run === undefined) {
    return { ok: false, error };
  }

  const today = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const persona = `Você é ${agent.name}. Hoje é ${today}. Execute a tarefa de forma independente. Entregue o resultado em texto, sem alegar ações externas.\n${agent.instructions}`;

  return { ok: true, runId: run.id, question, persona };
}

export async function execute(db: Database, job: Job, config = defaultConfig): Promise<Reply> {
  if (config.key === undefined || config.key === "") {
    return { ok: false, error: "A integração com a DeepSeek não está configurada." };
  }

  const work = await db.transaction((tx) => claim(tx, job, config));
  if (!work.ok) {
    return work;
  }

  const result = await config.respond(
    { question: work.question, history: [] },
    config.key,
    fetch,
    work.persona,
  );
  const note = result.ok && result.truncated ? "\n\nA resposta atingiu o limite de tamanho." : "";
  await db
    .update(executions)
    .set({
      status: result.ok ? "done" : "failed",
      output: result.ok ? result.answer + note : result.error,
    })
    .where(eq(executions.id, work.runId));

  return { ok: true, id: job.id, runId: work.runId };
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
