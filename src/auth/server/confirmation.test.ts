import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";

import { eq } from "drizzle-orm";

import * as tables from "../../database/schema/auth";
import { CONFIRMATION_MINUTES } from "../credentials";
import { account, baseURL, getCookie, openAuth } from "./auth-sample";

let access: Awaited<ReturnType<typeof openAuth>>;

beforeEach(async () => {
  access = await openAuth();
});

afterEach(async () => {
  setSystemTime();
  await access.close();
});

test("registration opens no session and sends a link that keeps the token out of the address", async () => {
  const response = await access.post("sign-up/email", account);
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()).toHaveLength(0);
  const link = access.lastLink("confirmation");
  expect(link.origin).toBe(baseURL);
  expect(link.pathname).toBe("/confirmar-email");
  expect(link.search).toBe("");
});

test("sign-in waits for the confirmation and sends a new link each time", async () => {
  await access.post("sign-up/email", account);
  const early = await access.post("sign-in/email", account);
  expect(early.status).toBe(403);
  expect(await early.json()).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });
  expect(early.headers.getSetCookie()).toHaveLength(0);
  expect(access.deliveries.map(({ kind }) => kind)).toEqual(["confirmation", "confirmation"]);
  await access.confirm();
  const current = await access.session(getCookie(await access.post("sign-in/email", account)));
  expect(current?.user.emailVerified).toBe(true);
});

test("a wrong password never reveals or emails an unconfirmed account", async () => {
  await access.post("sign-up/email", account);
  const wrong = await access.post("sign-in/email", { ...account, password: "not the password" });
  expect(wrong.status).toBe(401);
  expect(access.deliveries).toHaveLength(1);
});

test("a known address gets the same answer as a new one, and only its owner is told", async () => {
  await access.register();
  const known = await access.post("sign-up/email", { ...account, password: "Another password" });
  const fresh = await access.post("sign-up/email", { ...account, email: "new@example.org" });
  expect(known.status).toBe(fresh.status);
  const [knownBody, freshBody] = [await known.text(), await fresh.text()];
  const hideValues = (body: string) =>
    body.replaceAll(/"(id|email|createdAt|updatedAt)":"[^"]+"/g, '"$1"');
  expect(hideValues(knownBody)).toBe(hideValues(freshBody));
  expect(access.lastLink("existing").href).toBe(`${baseURL}/`);
  expect((await access.post("sign-in/email", account)).status).toBe(200);
});

test("confirming signs in, and the same link still asks for the password", async () => {
  await access.post("sign-up/email", account);
  const current = await access.session(await access.confirm());
  expect(current?.user).toMatchObject({ email: account.email, emailVerified: true });
  await access.confirm();
  const token = access.lastLink("confirmation").hash.slice(1);
  expect((await access.post("confirm-email", { token })).status).toBe(400);
});

test("a changed or expired link fails even with the right password", async () => {
  await access.post("sign-up/email", account);
  const token = access.lastLink("confirmation").hash.slice(1);
  const { password } = account;
  const check = await access.post("check-confirmation-link", { token });
  expect(await check.json()).toEqual({ email: account.email });
  expect((await access.post("confirm-email", { token: `${token}x`, password })).status).toBe(400);
  expect((await access.post("confirm-email", { token: "not a link", password })).status).toBe(400);
  setSystemTime(new Date(Date.now() + (CONFIRMATION_MINUTES + 1) * 60000));
  expect((await access.post("check-confirmation-link", { token })).status).toBe(400);
  expect((await access.post("confirm-email", { token, password })).status).toBe(400);
  setSystemTime();
  expect((await access.post("sign-in/email", account)).status).toBe(403);
});

test("the owner of an address never activates the password someone else registered", async () => {
  await access.post("sign-up/email", account);
  const token = access.lastLink("confirmation").hash.slice(1);
  const owner = { ...account, password: "The password of the owner" };
  const wrong = await access.post("confirm-email", { token, password: owner.password });
  expect(wrong.status).toBe(401);
  expect(wrong.headers.getSetCookie()).toHaveLength(0);
  expect((await access.post("sign-in/email", account)).status).toBe(403);

  await access.post("request-password-reset", { email: account.email });
  const reset = access.lastLink("reset").hash.slice(1);
  await access.post("reset-password", { token: reset, newPassword: owner.password });
  expect((await access.post("sign-in/email", account)).status).toBe(401);
  expect((await access.post("sign-in/email", owner)).status).toBe(200);
});

test("asking for another link answers the same for unknown, waiting and confirmed addresses", async () => {
  await access.post("sign-up/email", account);
  const waiting = await access.post("send-verification-email", { email: account.email });
  await access.confirm();
  const confirmed = await access.post("send-verification-email", { email: account.email });
  const unknown = await access.post("send-verification-email", { email: "no@example.org" });
  const answers = await Promise.all([waiting, confirmed, unknown].map((item) => item.text()));
  expect(new Set(answers).size).toBe(1);
  expect(access.deliveries).toHaveLength(2);
  expect((await access.post("send-verification-email", { email: account.email })).status).toBe(429);
});

test("with the mail service down, a waiting address answers like any other", async () => {
  await access.close();
  access = await openAuth({ mailIsDown: true });
  await access.post("sign-up/email", account);
  const waiting = await access.post("send-verification-email", { email: account.email });
  const unknown = await access.post("send-verification-email", { email: "no@example.org" });
  expect(waiting.status).toBe(200);
  expect(await waiting.text()).toBe(await unknown.text());
});

test("a blocked person cannot confirm or get a session", async () => {
  await access.post("sign-up/email", account);
  await access.database.update(tables.user).set({ banned: true });
  const token = access.lastLink("confirmation").hash.slice(1);
  const response = await access.post("confirm-email", { token, password: account.password });
  expect(response.status).toBe(403);
  expect(response.headers.getSetCookie()).toHaveLength(0);
});

test("a blocked person cannot sign in after confirming", async () => {
  await access.post("sign-up/email", account);
  await access.confirm();
  await access.database
    .update(tables.user)
    .set({ banned: true })
    .where(eq(tables.user.email, account.email));
  const response = await access.post("sign-in/email", account);
  expect(response.status).toBe(403);
  expect(await response.json()).not.toMatchObject({ code: "EMAIL_NOT_VERIFIED" });
});

test("checking a reset link keeps it usable, and an old or used one is refused", async () => {
  await access.register();
  await access.post("request-password-reset", { email: account.email });
  const token = access.lastLink("reset").hash.slice(1);
  const check = () => access.post("check-reset-link", { token });
  expect((await check()).status).toBe(200);
  expect((await check()).status).toBe(200);
  expect((await access.post("check-reset-link", { token: "x".repeat(24) })).status).toBe(400);
  expect((await access.post("check-reset-link", { token: "short" })).status).toBe(400);
  await access.post("reset-password", { token, newPassword: "Another password" });
  expect((await check()).status).toBe(400);
  await access.post("request-password-reset", { email: account.email });
  await access.database.update(tables.verification).set({ expiresAt: new Date(0) });
  const expired = access.lastLink("reset").hash.slice(1);
  expect((await access.post("check-reset-link", { token: expired })).status).toBe(400);
});
