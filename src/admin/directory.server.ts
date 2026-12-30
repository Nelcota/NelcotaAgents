import { and, desc, eq, sql } from "drizzle-orm";

import { quotaDay } from "../agents/quota.server";
import type { createAuth } from "../auth/server/auth.server";
import type { Database } from "../database/client.server";
import { agents, usage } from "../database/schema/agents";
import { audit } from "../database/schema/audit";
import { session, user } from "../database/schema/auth";
import { type AdminQuery, type DirectoryQuery, PAGE_SIZE, type UserAction } from "./model";
import { readReport } from "./reports/queries.server";

const activeSessions = and(eq(session.userId, user.id), sql`${session.expiresAt} > now()`);
const todayUsage = and(eq(usage.day, quotaDay), eq(usage.bucket, sql`'user:' || ${user.id}`));

function matchUsers({ situacao, busca }: DirectoryQuery) {
  const email =
    busca === undefined ? undefined : sql`strpos(lower(${user.email}), lower(${busca})) > 0`;

  if (situacao === "bloqueados") {
    return and(email, eq(user.banned, true));
  }

  if (situacao === "pendentes") {
    return and(email, eq(user.banned, false), eq(user.emailVerified, false));
  }

  if (situacao === "confirmados") {
    return and(email, eq(user.banned, false), eq(user.emailVerified, true));
  }

  if (situacao === "administradores") {
    return and(email, eq(user.role, "admin"));
  }

  if (situacao === "conectados") {
    return and(email, sql`exists(select 1 from ${session} where ${activeSessions})`);
  }

  if (situacao === "consumo") {
    return and(email, sql`exists(select 1 from ${usage} where ${todayUsage} and ${usage.count}>0)`);
  }

  return email;
}

async function readDirectory(database: Database, viewerId: string, query: DirectoryQuery) {
  const where = matchUsers(query);
  const total = await database.$count(user, where);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(query.pagina ?? 1, pages);
  const order = query.situacao === "consumo" ? desc(usage.count) : desc(user.createdAt);
  const rows = await database
    .select({
      id: user.id,
      email: user.email,
      name: user.name,
      verified: user.emailVerified,
      blocked: user.banned,
      admin: eq(user.role, "admin").mapWith(Boolean),
      agents: database.$count(agents, eq(agents.ownerId, user.id)),
      sessions: database.$count(session, activeSessions),
      used: sql<number>`coalesce(${usage.count},0)`,
      created: user.createdAt,
    })
    .from(user)
    .leftJoin(usage, todayUsage)
    .where(where)
    .orderBy(order, user.id)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return {
    total,
    page,
    pages,
    rows: rows.map(({ created, ...row }) => ({
      ...row,
      created: created.toISOString(),
      self: row.id === viewerId,
    })),
  };
}

export type Directory = Awaited<ReturnType<typeof readDirectory>>;

export async function readAdminPanel(
  database: Database,
  actor: { id: string; role?: string | null | undefined },
  query: AdminQuery | null,
) {
  if (actor.role !== "admin") {
    return { isAdmin: false, userCount: null, directory: null, report: null };
  }

  if (query !== null && "aba" in query) {
    const report = await readReport(database, query);
    const userCount = report.aba === "admin" ? report.snapshot.users : await database.$count(user);

    return { isAdmin: true, userCount, directory: null, report };
  }

  return directoryPanel(database, actor.id, query);
}

async function directoryPanel(database: Database, viewerId: string, query: DirectoryQuery | null) {
  const unfiltered = query !== null && query.busca === undefined && query.situacao === undefined;
  const [count, directory] = await Promise.all([
    unfiltered ? null : database.$count(user),
    query === null ? null : readDirectory(database, viewerId, query),
  ]);

  return { isAdmin: true, userCount: count ?? directory?.total ?? 0, directory, report: null };
}

export async function applyUserAction(
  auth: ReturnType<typeof createAuth>,
  headers: Headers,
  input: UserAction,
  database: Database,
) {
  const actor = await auth.api.getSession({ headers });
  if (actor?.user.role !== "admin" || actor.user.banned === true) {
    return { ok: false, signedOut: false };
  }

  const self = actor.user.id === input.userId;
  if (self && input.action !== "revoke") {
    return { ok: false, signedOut: false };
  }

  const request = { headers, body: { userId: input.userId } };
  const actions = {
    block: auth.api.banUser,
    unblock: auth.api.unbanUser,
    revoke: auth.api.revokeUserSessions,
  };
  await actions[input.action](request);
  try {
    await database
      .insert(audit)
      .values({ actorId: actor.user.id, targetId: input.userId, action: input.action });
  } catch {
    // Better Auth already applied the action. Retrying could close newly opened sessions.
    console.error("Failed to record administrative action", input.action);

    return { ok: true, signedOut: self, auditFailed: true };
  }

  return { ok: true, signedOut: self };
}
