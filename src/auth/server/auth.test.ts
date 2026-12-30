import { afterEach, beforeEach, expect, test } from "bun:test";

import type { Database } from "../../database/client.server";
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
let deliveries: { to: string; url: string }[];

beforeEach(async () => {
  deliveries = [];
  address += 1;
  fixture = await createTestDatabase();
  database = fixture.database;
  auth = createAuth({
    database,
    baseURL,
    secret: crypto.randomUUID(),
    deliver: ({ to, url }) => {
      deliveries.push({ to, url });

      return Promise.resolve();
    },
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

test("the panel requires a session and only exposes the current user's safe device details", async () => {
  expect(await readPanel(auth, new Headers(), database)).toBeNull();
  expect((await post("update-user", { name: "Visitor" })).status).toBe(401);
  const cookie = getCookie(await post("sign-up/email", account));
  const other = getCookie(await post("sign-up/email", { ...account, email: "other@example.org" }));
  expect((await post("update-user", { name: " Ana " }, cookie)).ok).toBe(true);
  expect((await post("update-user", { name: " ", image: "x" }, cookie)).status).toBe(400);
  expect((await post("update-user", { name: "Ana", email: "x@example.org" }, cookie)).status).toBe(
    400,
  );
  const panel = await readPanel(auth, new Headers({ cookie }), database);
  expect(panel?.name).toBe("Ana");
  expect(panel?.sessions).toHaveLength(1);
  expect(panel?.sessions.map((row) => Object.keys(row).sort())).toEqual([
    ["browser", "current", "device", "started"],
  ]);
  expect((await session(other))?.user.name).toBe(account.name);
});

test("closing other sessions leaves this device and other accounts connected", async () => {
  const first = getCookie(await post("sign-up/email", account));
  const second = getCookie(await post("sign-in/email", account));
  const other = getCookie(await post("sign-up/email", { ...account, email: "other@example.org" }));
  expect((await readPanel(auth, new Headers({ cookie: first }), database))?.sessions).toHaveLength(
    2,
  );
  expect((await post("revoke-other-sessions", {}, first)).ok).toBe(true);
  expect(await session(second)).toBeNull();
  expect((await session(first))?.user.email).toBe(account.email);
  expect((await session(other))?.user.email).toBe("other@example.org");
});

test("changing a password needs the current password and replaces the other sessions", async () => {
  const cookie = getCookie(await post("sign-up/email", account));
  const other = getCookie(await post("sign-in/email", account));
  const change = {
    currentPassword: account.password,
    newPassword: "Different password",
    revokeOtherSessions: true,
  };
  expect((await post("change-password", change)).status).toBe(401);
  expect(
    (await post("change-password", { ...change, currentPassword: "not correct" }, cookie)).ok,
  ).toBe(false);
  expect(
    (await post("change-password", { ...change, revokeOtherSessions: false }, cookie)).ok,
  ).toBe(false);
  const response = await post("change-password", change, cookie);
  expect((await session(getCookie(response)))?.user.email).toBe(account.email);
  expect(await session(other)).toBeNull();
  expect((await post("sign-in/email", account)).status).toBe(401);
});

function getCookie(response: Response) {
  const cookie = response.headers.getSetCookie().find((value) => value.includes("session_token="));

  if (cookie === undefined) {
    throw new Error("Expected a session cookie");
  }

  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=Lax/i);

  return cookie.split(";")[0] ?? "";
}

test("registration signs in immediately without verifying the email", async () => {
  const response = await post("sign-up/email", account);
  expect(response.status).toBe(200);
  const current = await session(getCookie(response));
  expect(current?.user.email).toBe(account.email);
  expect(current?.user.emailVerified).toBe(false);
  const [row] = await database
    .select({ password: tables.account.password })
    .from(tables.account)
    .limit(1);
  expect(row?.password).toMatch(/^\$argon2id\$/);
});

test("existing credential records retain their identity and password after migration", async () => {
  const id = "existing-user";
  const createdAt = new Date("2025-10-02T10:03:07.059Z");
  const password = await Bun.password.hash(account.password, "argon2id");
  await database.insert(tables.user).values({
    id,
    name: account.name,
    email: account.email,
    createdAt,
    updatedAt: createdAt,
  });
  await database.insert(tables.account).values({
    id: "existing-account",
    accountId: id,
    userId: id,
    providerId: "credential",
    password,
    createdAt,
    updatedAt: createdAt,
  });

  const response = await post("sign-in/email", {
    email: account.email,
    password: account.password,
  });
  const current = await session(getCookie(response));
  expect(current?.user.id).toBe(id);
  expect(current?.user.createdAt).toEqual(createdAt);
  expect(await database.$count(tables.account)).toBe(1);
});

test("sign-out invalidates the cookie and password alone restores access", async () => {
  const cookie = getCookie(await post("sign-up/email", account));
  expect((await post("sign-out", {}, cookie)).status).toBe(200);
  expect(await session(cookie)).toBeNull();
  const login = await post("sign-in/email", { email: account.email, password: account.password });
  expect((await session(getCookie(login)))?.user.email).toBe(account.email);
});

test("another user's password cannot grant access and a new sign-up cannot replace an account", async () => {
  const cookie = getCookie(await post("sign-up/email", account));
  const second = { ...account, email: "second@example.org", password: "Different secret" };
  const other = getCookie(await post("sign-up/email", second));
  expect((await session(other))?.user.email).toBe(second.email);
  expect((await session(cookie))?.user.email).toBe(account.email);
  const invalid = { ...account, password: second.password };
  expect((await post("sign-up/email", invalid)).ok).toBe(false);
  expect((await post("sign-in/email", invalid)).status).toBe(401);
  expect(await session("")).toBeNull();
  expect(await session(cookie + "x")).toBeNull();
});

test.each(["", "1234567", "        ", "x".repeat(129)])(
  "rejects invalid password sample %#",
  async (password) => {
    expect((await post("sign-up/email", { ...account, password })).status).toBe(400);
  },
);

test("rejects malformed emails and cross-site submissions", async () => {
  expect((await post("sign-up/email", { ...account, email: "<script>" })).status).toBe(400);
  expect((await post("sign-up/email", account, "", "https://untrusted.example")).status).toBe(403);
});

test("limits repeated sign-in requests", async () => {
  const responses = await Promise.all(Array.from({ length: 11 }, () => post("sign-in/email", {})));
  expect(responses.filter((response) => response.status === 429)).toHaveLength(1);
});

test.each([8, 128])("accepts a password at the %i character boundary", async (length) => {
  const password = "x".repeat(length);
  expect((await post("sign-up/email", { ...account, password })).status).toBe(200);
});

test("sign-up and login use browser session cookies when persistence is off", async () => {
  const signup = await post("sign-up/email", { ...account, rememberMe: false });
  const firstCookie = getCookie(signup);
  expect(signup.headers.getSetCookie().find((value) => value.startsWith(firstCookie))).not.toMatch(
    /Max-Age|Expires/i,
  );
  const login = await post("sign-in/email", { ...account, rememberMe: false });
  const cookie = getCookie(login);
  expect(login.headers.getSetCookie().find((value) => value.startsWith(cookie))).not.toMatch(
    /Max-Age|Expires/i,
  );
});

test("registration rejects profile fields outside the sign-up form", async () => {
  const response = await post("sign-up/email", { ...account, image: "https://example.org/image" });
  expect(response.status).toBe(400);
  expect(await database.$count(tables.user)).toBe(0);
});

test("registration rejects a missing password", async () => {
  const response = await post("sign-up/email", { name: account.name, email: account.email });
  expect(response.status).toBe(400);
});

test("session cookies are temporary even when the caller omits rememberMe", async () => {
  const signup = await post("sign-up/email", account);
  const login = await post("sign-in/email", { email: account.email, password: account.password });

  for (const response of [signup, login]) {
    const cookie = getCookie(response);
    const header = response.headers.getSetCookie().find((value) => value.startsWith(cookie));

    expect(header).toBeDefined();
    expect(header).not.toMatch(/Max-Age|Expires/i);
  }
});

test.each([{ rememberMe: true }, { callbackURL: "/" }, { image: "https://example.org" }])(
  "sign-in rejects session persistence and unsupported request fields %#",
  async (extra) => {
    await post("sign-up/email", account);
    const login = { email: account.email, password: account.password };
    const response = await post("sign-in/email", { ...login, ...extra });

    expect(response.status).toBe(400);
    expect(response.headers.getSetCookie()).toHaveLength(0);
  },
);

async function requestLink() {
  const response = await post("request-password-reset", { email: account.email });
  const delivery = deliveries[0];

  if (!response.ok || delivery === undefined) {
    throw new Error("Expected a reset email");
  }

  return new URL(delivery.url);
}

test("the reset request has the same response for unknown and registered addresses", async () => {
  const missing = await post("request-password-reset", { email: account.email });
  expect(missing.status).toBe(200);
  expect(deliveries).toHaveLength(0);
  await post("sign-up/email", account);
  const known = await post("request-password-reset", { email: account.email });
  expect(known.status).toBe(200);
  expect(await known.text()).toEqual(await missing.text());
  expect(deliveries.map(({ to }) => to)).toEqual([account.email]);
});

test("a single-use reset replaces the old password and revokes active sessions", async () => {
  const cookie = getCookie(await post("sign-up/email", account));
  const link = await requestLink();
  expect(link.origin).toBe(baseURL);
  expect(link.pathname).toBe("/redefinir-senha");
  expect(link.search).toBe("");
  const token = link.hash.slice(1);
  expect(token.length).toBeGreaterThan(0);
  const newPassword = "Another strong password";
  expect((await post("reset-password", { token, newPassword: "        " })).status).toBe(400);
  expect((await post("reset-password", { token, newPassword })).status).toBe(200);
  expect(await session(cookie)).toBeNull();
  expect((await post("reset-password", { token, newPassword: account.password })).status).toBe(400);
  expect((await post("sign-in/email", account)).status).toBe(401);
  expect(
    (await post("sign-in/email", { email: account.email, password: newPassword })).status,
  ).toBe(200);
});

test("expired links cannot change a password", async () => {
  await post("sign-up/email", account);
  const link = await requestLink();
  await database
    .update(tables.verification)
    .set({ expiresAt: new Date("2000-01-01T00:00:00.000Z") });
  const response = await post("reset-password", {
    token: link.hash.slice(1),
    newPassword: "New password",
  });
  expect(response.status).toBe(400);
  expect((await post("sign-in/email", account)).status).toBe(200);
});

test("reset rejects an external redirect, invalid token and invalid email", async () => {
  expect(
    (
      await post("request-password-reset", {
        email: account.email,
        redirectTo: "https://other.example",
      })
    ).ok,
  ).toBe(false);
  expect((await post("request-password-reset", { email: "bad-address" })).status).toBe(400);
  expect(
    (await post("reset-password", { newPassword: account.password, token: "invalid" })).status,
  ).toBe(400);
  expect(deliveries).toHaveLength(0);
});
