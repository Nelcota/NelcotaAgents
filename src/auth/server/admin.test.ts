import { afterEach, beforeEach, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { applyUserAction } from "../../admin/directory.server";
import { quotaDay } from "../../agents/quota.server";
import type { Database } from "../../database/client.server";
import { usage } from "../../database/schema/agents";
import * as tables from "../../database/schema/auth";
import { createTestDatabase } from "../../database/test-database";
import { createAuth } from "./auth.server";
import { readPanel } from "./panel.server";

const baseURL = "http://localhost:3000";
const account = { name: "Tester", email: "test@example.com", password: "A test password" };
let address = 0;
let fixture: Awaited<ReturnType<typeof createTestDatabase>> | undefined;
let database: Database;
let auth: ReturnType<typeof createAuth>;

beforeEach(async () => {
  address += 1;
  fixture = await createTestDatabase();
  database = fixture.database;
  auth = createAuth({
    database,
    baseURL,
    secret: crypto.randomUUID(),
    deliver: () => Promise.resolve(),
  });
});

afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

function post(path: string, body: unknown, cookie = "", origin = baseURL) {
  return auth.handler(
    new Request(`${baseURL}/api/auth/${path}`, {
      method: "POST",
      headers: {
        origin,
        cookie,
        "x-client-ip": `192.0.2.${address}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }),
  );
}

function session(cookie: string) {
  return auth.api.getSession({ headers: new Headers({ cookie }) });
}

async function adminFixture() {
  const cookie = getCookie(await post("sign-up/email", account));
  const [admin] = await database
    .update(tables.user)
    .set({ role: "admin", emailVerified: true })
    .where(eq(tables.user.email, account.email))
    .returning({ id: tables.user.id });
  const member = { ...account, email: "other@example.org" };
  const memberCookie = getCookie(await post("sign-up/email", member));
  const actor = await session(memberCookie);
  if (admin === undefined || actor === null) {
    throw new Error("Missing test account");
  }

  return {
    adminId: admin.id,
    member,
    memberId: actor.user.id,
    memberCookie,
    headers: new Headers({ cookie, origin: baseURL }),
  };
}

function getCookie(response: Response) {
  const cookie = response.headers.getSetCookie().find((value) => value.includes("session_token="));

  if (cookie === undefined) {
    throw new Error("Expected a session cookie");
  }

  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=Lax/i);

  return cookie.split(";")[0] ?? "";
}

test("only administrators can see the directory or manage accounts", async () => {
  const { adminId, memberCookie, headers } = await adminFixture();
  const ordinary = new Headers({ cookie: memberCookie, origin: baseURL });
  const panel = await readPanel(auth, ordinary, database, {});
  expect(panel?.directory).toBeNull();
  expect(panel?.userCount).toBeNull();
  expect(panel?.isAdmin).toBe(false);
  expect((await post("update-user", { name: "New", role: "admin" }, memberCookie)).ok).toBe(false);
  expect(
    (await post("sign-up/email", { ...account, email: "extra@example.org", role: "admin" })).ok,
  ).toBe(false);
  await Promise.all(
    (["block", "unblock", "revoke"] as const).map(async (action) => {
      const request = { userId: adminId, action };
      expect((await applyUserAction(auth, ordinary, request, database)).ok).toBe(false);
      expect((await applyUserAction(auth, new Headers(), request, database)).ok).toBe(false);
    }),
  );

  expect(
    (await applyUserAction(auth, headers, { userId: adminId, action: "block" }, database)).ok,
  ).toBe(false);
  expect((await readPanel(auth, headers, database, {}))?.userCount).toBe(2);
});

test("reports require an active administrator and log only successful changes", async () => {
  const { headers, memberCookie, memberId, adminId } = await adminFixture();
  const report = { aba: "auditoria", periodo: 7 } as const;
  const ordinary = new Headers({ cookie: memberCookie });
  expect(
    (await readPanel(auth, ordinary, database, { aba: "admin", periodo: 7 }))?.report,
  ).toBeNull();
  expect(
    (await readPanel(auth, ordinary, database, { aba: "execucoes", periodo: 7 }))?.report,
  ).toBeNull();
  expect(await readPanel(auth, new Headers(), database, report)).toBeNull();
  expect((await readPanel(auth, ordinary, database, report))?.report).toBeNull();
  await applyUserAction(auth, headers, { userId: adminId, action: "block" }, database);
  await applyUserAction(auth, headers, { userId: memberId, action: "revoke" }, database);
  const result = (await readPanel(auth, headers, database, report))?.report;
  expect(result).toMatchObject({
    aba: "auditoria",
    total: 1,
    rows: [{ action: "revoke", actor: account.email, target: "other@example.org" }],
  });
  await database.update(tables.user).set({ role: "user" }).where(eq(tables.user.id, adminId));
  expect((await readPanel(auth, headers, database, report))?.report).toBeNull();
});

test("daily consumption lists only accounts using quota in descending order", async () => {
  const { headers, memberId, adminId } = await adminFixture();
  const query = { situacao: "consumo" } as const;
  expect((await readPanel(auth, headers, database, query))?.directory?.total).toBe(0);
  await database.insert(usage).values([
    { day: quotaDay, bucket: "project", count: 8 },
    { day: quotaDay, bucket: "user:" + memberId, count: 2 },
    { day: quotaDay, bucket: "user:" + adminId, count: 6 },
    { day: "2000-01-01", bucket: "user:" + memberId, count: 9 },
  ]);
  expect((await readPanel(auth, headers, database, query))?.directory).toMatchObject({
    total: 2,
    rows: [
      { id: adminId, used: 6 },
      { id: memberId, used: 2 },
    ],
  });
});

test("filters account access and displays live counts", async () => {
  const { headers, member } = await adminFixture();
  const panel = await readPanel(auth, headers, database, { busca: member.email });
  expect(panel?.directory?.rows[0]).toMatchObject({ admin: false, sessions: 1, agents: 0 });
  expect(
    (await readPanel(auth, headers, database, { situacao: "administradores" }))?.directory?.total,
  ).toBe(1);
  expect(
    (await readPanel(auth, headers, database, { situacao: "conectados" }))?.directory?.total,
  ).toBe(2);
  expect(
    (await readPanel(auth, headers, database, { situacao: "confirmados" }))?.directory?.total,
  ).toBe(1);
});
test("admin search, blocking and unblocking affect only the selected member", async () => {
  const { headers, member, memberId: userId, memberCookie } = await adminFixture();
  const panel = await readPanel(auth, headers, database, {
    busca: "OTHER@",
    situacao: "pendentes",
  });
  expect(panel?.directory?.rows.map((row) => row.email)).toEqual([member.email]);
  expect((await readPanel(auth, headers, database, { busca: "%" }))?.directory?.total).toBe(0);
  expect((await applyUserAction(auth, headers, { userId, action: "block" }, database)).ok).toBe(
    true,
  );
  expect(await session(memberCookie)).toBeNull();
  expect((await post("sign-in/email", member)).status).toBe(403);
  expect(
    (await readPanel(auth, headers, database, { situacao: "bloqueados" }))?.directory?.total,
  ).toBe(1);
  expect(
    (await readPanel(auth, headers, database, { situacao: "pendentes" }))?.directory?.total,
  ).toBe(0);
  expect((await applyUserAction(auth, headers, { userId, action: "unblock" }, database)).ok).toBe(
    true,
  );
  expect((await post("sign-in/email", member)).ok).toBe(true);
});

test("admin revocation ends all member sessions without blocking the next sign-in", async () => {
  const { memberId: userId, member, headers, memberCookie } = await adminFixture();
  const second = getCookie(await post("sign-in/email", member));
  expect((await applyUserAction(auth, headers, { userId, action: "revoke" }, database)).ok).toBe(
    true,
  );
  expect(await session(memberCookie)).toBeNull();
  expect(await session(second)).toBeNull();
  expect((await post("sign-in/email", member)).ok).toBe(true);
  expect((await readPanel(auth, headers, database, {}))?.isAdmin).toBe(true);
});

test("the directory paginates and checks a demoted administrator again", async () => {
  const { adminId, headers, memberId } = await adminFixture();
  await database.insert(tables.user).values(
    Array.from({ length: 25 }, (_, index) => ({
      id: crypto.randomUUID(),
      name: "Test member",
      email: `member${index}@example.org`,
    })),
  );
  const panel = await readPanel(auth, headers, database, { pagina: 2 });
  expect(panel?.userCount).toBe(27);
  expect(panel?.directory?.rows).toHaveLength(2);
  expect(panel?.directory?.pages).toBe(2);
  await database.update(tables.user).set({ role: "user" }).where(eq(tables.user.id, adminId));
  expect((await readPanel(auth, headers, database, {}))?.directory).toBeNull();
  expect(
    (await applyUserAction(auth, headers, { action: "block", userId: memberId }, database)).ok,
  ).toBe(false);
});
