import { expect, test } from "bun:test";
import { ok } from "node:assert/strict";

import { sql } from "drizzle-orm";

import { flower } from "../../agents/flower/design";
import { quotaError } from "../../agents/quota.server";
import { timeoutMessage } from "../../assistant/deepseek.server";
import type { Database } from "../../database/client.server";
import { agents, executions, usage } from "../../database/schema/agents";
import { audit } from "../../database/schema/audit";
import { user } from "../../database/schema/auth";
import { createTestDatabase } from "../../database/test-database";
import { reportQuery } from "../model";
import { readReport } from "./queries.server";
import { exportDaily, summarize } from "./summary";

test("reports accept only supported periods, filters and pages", () => {
  for (const periodo of [7, 14, 30]) {
    expect(reportQuery.safeParse({ aba: "admin", periodo }).success).toBe(true);
  }

  for (const invalid of [
    { periodo: 31 },
    { periodo: 6 },
    { pagina: 0 },
    { origem: "scheduled" },
    { evento: "delete" },
    { resultado: "all" },
    { role: "admin" },
  ]) {
    expect(reportQuery.safeParse({ aba: "admin", periodo: 7, ...invalid }).success).toBe(false);
  }
});

async function setup(db: Database) {
  await db.insert(user).values({ id: "a", name: "Sample", email: "sample@example.org" });
  const [agent] = await db
    .insert(agents)
    .values({
      ownerId: "a",
      name: "private name",
      task: "private task",
      appearance: flower,
      instructions: "private instructions",
      days: [1, 2, 3, 4, 5, 6, 7],
      time: "09:00",
      nextAt: sql`now()-interval '1 hour'`,
    })
    .returning({ id: agents.id });
  if (agent === undefined) {
    throw new Error("Missing test agent");
  }

  const day = sql`(now() at time zone 'America/Sao_Paulo')::date`;
  const start = sql`(${day}-6)::timestamp at time zone 'America/Sao_Paulo'`;
  const run = {
    agentId: agent.id,
    prompt: "private input",
    output: "private output",
    scheduled: false,
  };
  await db.insert(executions).values([
    { ...run, status: "done", started: start },
    { ...run, status: "failed", started: sql`${start}-interval '1 second'` },
    { ...run, status: "running", started: sql`${start}+interval '1 hour'`, scheduled: true },
    { ...run, status: "running" },
  ]);
  await db
    .insert(usage)
    .values({ day: sql`to_char(${day},'YYYY-MM-DD')`, bucket: "project", count: 6 });

  return run;
}

test("audit pagination respects the action filter and the time range", async () => {
  const { database: db, close } = await createTestDatabase();
  try {
    await db
      .insert(audit)
      .values([
        ...Array.from({ length: 26 }, () => ({ action: "block" as const })),
        { action: "revoke" },
        { action: "block", createdAt: sql`now()-interval '20 days'` },
      ]);
    const page = await readReport(db, {
      aba: "auditoria",
      periodo: 14,
      evento: "block",
      pagina: 2,
    });
    expect(page).toMatchObject({
      total: 26,
      pages: 2,
      page: 2,
      rows: [{ actor: null, target: null, action: "block" }],
    });
    const empty = await readReport(db, { aba: "auditoria", periodo: 7, evento: "unblock" });
    expect(empty).toMatchObject({ total: 0, pages: 1, rows: [] });
  } finally {
    await close();
  }
});

test("only known failure categories are returned and deleted agents still consume quota", async () => {
  const { database: db, close } = await createTestDatabase();
  try {
    const run = await setup(db);
    await db.insert(executions).values([
      { ...run, status: "failed", output: quotaError },
      { ...run, status: "failed", output: timeoutMessage },
      { ...run, status: "failed", output: "private details" },
    ]);
    const report = await readReport(db, {
      aba: "execucoes",
      periodo: 7,
      resultado: "failed",
      origem: "manual",
    });
    ok(report.aba === "execucoes");
    expect(report.total).toBe(3);
    expect(new Set(report.rows.map((row) => row.reason))).toEqual(
      new Set(["Cota diária atingida", "Sem diagnóstico", "Tempo esgotado"]),
    );
    expect(JSON.stringify(report)).not.toContain("private");
    await db.delete(agents).where(sql`${agents.id}=${run.agentId}`);
    const result = await metrics(db);
    expect(summarize(result.days)).toMatchObject({ runs: 0, success: null, usage: 6 });
    expect(result.snapshot).toMatchObject({ agents: 0, used: 6 });
  } finally {
    await close();
  }
});

async function metrics(db: Database) {
  const summary = await readReport(db, { aba: "admin", periodo: 7 });
  if (summary.aba !== "admin") {
    throw new Error("Missing report");
  }

  return summary;
}

test("local days include empty dates, separate quota and exclude private content", async () => {
  const { database: db, close } = await createTestDatabase();
  try {
    await setup(db);
    const summary = await metrics(db);
    expect(summary.snapshot).toMatchObject({
      overdue: 1,
      agents: 1,
      users: 1,
      used: 6,
      scheduled: 1,
    });
    expect(summary.days).toHaveLength(7);
    expect(summary.days[0]).toMatchObject({ runs: 2, done: 1, failed: 1, scheduled: 1 });
    expect(summary.previous.at(-1)?.runs).toBe(1);
    expect(summarize(summary.days)).toMatchObject({ runs: 3, success: 0.5, usage: 6 });
    expect(summarize([]).success).toBeNull();
    expect(exportDaily(summary.days).split("\r\n")).toHaveLength(8);
    const list = await readReport(db, {
      aba: "execucoes",
      periodo: 7,
      resultado: "failed",
      origem: "agendada",
      pagina: 2,
    });
    expect(list).toMatchObject({
      total: 1,
      page: 1,
      rows: [{ status: "failed", scheduled: true, reason: "Interrompida" }],
    });
    expect(JSON.stringify([list, summary])).not.toContain("private");
    const all = await readReport(db, { aba: "execucoes", periodo: 30 });
    expect(all).toMatchObject({ total: 4 });
    expect(JSON.stringify(all)).not.toContain("private");
  } finally {
    await close();
  }
});
