import { expect } from "bun:test";

import { createTestDatabase } from "../../database/test-database";
import { createAuth, type Message } from "./auth.server";

export const baseURL = "http://localhost:3000";
export const account = {
  name: "Tester",
  email: "test@example.com",
  password: "A test password",
};
let address = 0;

export function getCookie(response: Response) {
  const cookie = response.headers.getSetCookie().find((value) => value.includes("session_token="));

  if (cookie === undefined) {
    throw new Error("Expected a session cookie");
  }

  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=Lax/i);

  return cookie.split(";")[0] ?? "";
}

// Each fixture has its own address, so the request limits of one test never reach another.
export async function openAuth({ mailIsDown = false } = {}) {
  const { database, close } = await createTestDatabase();
  const deliveries: Message[] = [];
  address += 1;
  const clientIp = `192.0.2.${address}`;
  const auth = createAuth({
    database,
    baseURL,
    secret: crypto.randomUUID(),
    deliver: (message) => {
      deliveries.push(message);

      return mailIsDown ? Promise.reject(new Error("Mail is down")) : Promise.resolve();
    },
  });

  function post(path: string, body: unknown, cookie = "", origin = baseURL) {
    return auth.handler(
      new Request(`${baseURL}/api/auth/${path}`, {
        method: "POST",
        headers: { origin, cookie, "x-client-ip": clientIp, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  }

  function session(cookie: string) {
    return auth.api.getSession({ headers: new Headers({ cookie }) });
  }

  function lastLink(kind: Message["kind"], to = account.email) {
    const message = deliveries.findLast((item) => item.kind === kind && item.to === to);

    if (message === undefined) {
      throw new Error(`Expected a ${kind} email`);
    }

    return new URL(message.url);
  }

  async function confirm(person = account) {
    const token = lastLink("confirmation", person.email).hash.slice(1);
    const response = await post("confirm-email", { token, password: person.password });
    expect(response.status).toBe(200);

    return getCookie(response);
  }

  async function register(person = account) {
    expect((await post("sign-up/email", person)).status).toBe(200);

    return confirm(person);
  }

  return { auth, database, close, deliveries, post, session, lastLink, confirm, register };
}
