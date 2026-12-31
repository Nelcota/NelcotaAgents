import Bowser from "bowser";

import { readAdminPanel } from "../../admin/directory.server";
import type { AdminQuery } from "../../admin/model";
import { remaining } from "../../agents/quota.server";
import { listAgents } from "../../agents/repository.server";
import type { Database } from "../../database/client.server";
import type { createAuth } from "./auth.server";

function deviceInfo(agent?: string | null) {
  const parsed =
    agent == null || agent.trim() === "" ? undefined : Bowser.parse(agent.slice(0, 512));

  return {
    browser: parsed?.browser.name ?? "Navegador",
    device: parsed?.os.name ?? "Dispositivo desconhecido",
  };
}

export async function readPanel(
  auth: ReturnType<typeof createAuth>,
  headers: Headers,
  database: Database,
  query: AdminQuery | null = null,
) {
  const current = await auth.api.getSession({ headers });

  if (current === null || current.user.banned === true) {
    return null;
  }

  // Session tokens, IPs and raw user agents stay on the server.
  const [sessions, adminPanel, profiles, available] = await Promise.all([
    auth.api.listSessions({ headers }),
    readAdminPanel(database, current.user, query),
    listAgents(database, current.user.id),
    remaining(database, current.user.id),
  ]);
  const others = sessions
    .filter((row) => row.id !== current.session.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return {
    ...adminPanel,
    agents: profiles,
    available,
    name: current.user.name,
    email: current.user.email,
    joined: current.user.createdAt.toISOString(),
    asOf: new Date().toISOString(),
    sessions: [current.session, ...others].map((row) => ({
      ...deviceInfo(row.userAgent),
      current: row.id === current.session.id,
      started: row.createdAt.toISOString(),
    })),
  };
}
