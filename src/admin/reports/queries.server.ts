import { and, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";

import { RUN_EXPIRY_MS } from "../../agents/model";
import { limits, quotaError } from "../../agents/quota.server";
import { errors, timeoutMessage } from "../../assistant/deepseek.server";
import type { Database } from "../../database/client.server";
import { agents, executions, usage } from "../../database/schema/agents";
import { audit } from "../../database/schema/audit";
import { session, user } from "../../database/schema/auth";
import { PAGE_SIZE, type ReportQuery } from "../model";

const count = z.int().nonnegative();
const snapshot = z.strictObject({
  users: count,
  admins: count,
  blocked: count,
  pending: count,
  connected: count,
  sessions: count,
  agents: count,
  owners: count,
  paused: count,
  scheduled: count,
  overdue: count,
  used: count,
});
const daily = z.strictObject({
  date: z.iso.date(),
  users: count,
  agents: count,
  runs: count,
  done: count,
  failed: count,
  scheduled: count,
  usage: count,
});
const today = sql`(now() at time zone 'America/Sao_Paulo')::date`;
const status = sql<"done" | "failed" | "running">`case when ${executions.status}='running'
  and ${executions.started}<now()-${RUN_EXPIRY_MS} * interval '1 millisecond'
  then 'failed' else ${executions.status} end`;

function since(days: number) {
  return sql`(${today} - ${days - 1}::int)::timestamp at time zone 'America/Sao_Paulo'`;
}

// Only fixed categories leave PostgreSQL, never the output of a private run.
const failureReason = sql<string | null>`case
  when ${status}<>'failed' then null
  when ${executions.status}='running' then 'Interrompida'
  when ${executions.output}=${quotaError} then 'Cota diária atingida'
  when ${executions.output}=${timeoutMessage} then 'Tempo esgotado'
  when ${executions.output}=${errors.get(401)} then 'Chave recusada'
  when ${executions.output}=${errors.get(402)} then 'Saldo insuficiente'
  when ${executions.output}=${errors.get(429)} then 'Limite do provedor'
  else 'Sem diagnóstico' end`;

async function snapshotNow(db: Database) {
  const totals = await db.execute(sql`
    select * from (
      select count(*)::int users, (count(*) filter(where role='admin'))::int admins,
      (count(*) filter(where banned))::int blocked,
      (count(*) filter(where not banned and not email_verified))::int pending
      from ${user}
    ) accounts cross join (
      select count(*)::int sessions, count(distinct user_id)::int connected
      from ${session} where expires_at>now()
    ) logged cross join (
      select count(*)::int agents,count(distinct owner_id)::int owners,
      (count(*) filter(where paused))::int paused,
      (count(*) filter(where cardinality(days)>0 and not paused and not banned))::int scheduled,
      (count(*) filter(where not paused and not banned and next_at<now()-interval '2 minutes'))::int overdue
      from ${agents} join ${user} on ${user.id}=${agents.ownerId}
    ) routines cross join (
      select coalesce(max(count),0) used from ${usage}
      where day=to_char(${today},'YYYY-MM-DD') and bucket='project'
    ) quota
  `);

  return {
    ...snapshot.parse(totals.rows[0]),
    limits,
    configured: Boolean(process.env.DEEPSEEK_API_KEY?.trim()),
  };
}

async function timeline(db: Database, period: number) {
  const length = period * 2;
  const start = since(length);
  const result = await db.execute(sql`
    with calendar as (
      select ${today}-n as day from generate_series(0,${length - 1}::int) days(n)
    ), signups as (
      select (created_at at time zone 'America/Sao_Paulo')::date as day,count(*)::int users
      from ${user} where created_at>=${start} group by 1
    ), created as (
      select (created_at at time zone 'America/Sao_Paulo')::date as day,count(*)::int agents
      from ${agents} where created_at>=${start} group by 1
    ), activity as (
      select (started at time zone 'America/Sao_Paulo')::date as day,count(*)::int runs,
        (count(*) filter(where status='done'))::int done,
        (count(*) filter(where ${status}='failed'))::int failed,
        (count(*) filter(where scheduled))::int scheduled
      from ${executions} where started>=${start} group by 1
    )
    select to_char(calendar.day,'YYYY-MM-DD') as date,
      coalesce(users,0) users,coalesce(agents,0) agents,coalesce(runs,0) runs,
      coalesce(done,0) done,coalesce(failed,0) failed,coalesce(scheduled,0) scheduled,
      coalesce(${usage.count},0) usage
    from calendar left join signups using(day) left join created using(day)
      left join activity using(day) left join ${usage}
        on ${usage.day}=to_char(calendar.day,'YYYY-MM-DD') and ${usage.bucket}='project'
    order by calendar.day
  `);
  const rows = z.array(daily).length(length).parse(result.rows);

  return { days: rows.slice(period), previous: rows.slice(0, period) };
}

function pagination(total: number, requested = 1) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested, pages);

  return { page, pages, total };
}

async function runs(db: Database, query: ReportQuery) {
  const { periodo, resultado, origem } = query;
  const where = and(
    sql`${executions.started} >= ${since(periodo)}`,
    resultado === undefined ? undefined : eq(status, resultado),
    origem === undefined ? undefined : eq(executions.scheduled, origem === "agendada"),
  );
  const page = pagination(await db.$count(executions, where), query.pagina);
  const rows = await db
    .select({
      id: executions.id,
      started: executions.started,
      scheduled: executions.scheduled,
      status,
      reason: failureReason,
      email: user.email,
      agent: agents.id,
    })
    .from(executions)
    .innerJoin(agents, eq(agents.id, executions.agentId))
    .innerJoin(user, eq(user.id, agents.ownerId))
    .where(where)
    .orderBy(desc(executions.started), executions.id)
    .limit(PAGE_SIZE)
    .offset((page.page - 1) * PAGE_SIZE);

  return {
    aba: "execucoes" as const,
    ...page,
    rows: rows.map(({ started, ...row }) => ({ ...row, started: started.toISOString() })),
  };
}

async function events(db: Database, query: ReportQuery) {
  const target = alias(user, "target");
  const where = and(
    sql`${audit.createdAt} >= ${since(query.periodo)}`,
    query.evento === undefined ? undefined : eq(audit.action, query.evento),
  );
  const page = pagination(await db.$count(audit, where), query.pagina);
  const rows = await db
    .select({
      id: audit.id,
      started: audit.createdAt,
      actor: user.email,
      target: target.email,
      action: audit.action,
    })
    .from(audit)
    .leftJoin(user, eq(user.id, audit.actorId))
    .leftJoin(target, eq(target.id, audit.targetId))
    .where(where)
    .orderBy(desc(audit.createdAt), audit.id)
    .limit(PAGE_SIZE)
    .offset((page.page - 1) * PAGE_SIZE);

  return {
    aba: "auditoria" as const,
    ...page,
    rows: rows.map(({ started, ...row }) => ({ ...row, started: started.toISOString() })),
  };
}

export async function readReport(db: Database, query: ReportQuery) {
  switch (query.aba) {
    case "execucoes":
      return runs(db, query);
    case "auditoria":
      return events(db, query);
    case "admin": {
      const [totals, series] = await Promise.all([snapshotNow(db), timeline(db, query.periodo)]);

      return { aba: "admin" as const, snapshot: totals, ...series };
    }
  }
}
