import { expect, test } from "bun:test";

import { databaseUrl, testDatabaseUrl } from "./connection.server";

const local = "postgresql://agents:sample@127.0.0.1:5457/agents";

test("accepts local PostgreSQL and verified remote connections", () => {
  expect(databaseUrl.parse(local)).toBe(local);
  const remote = "postgres://agents:sample@db.example.org/agents?sslmode=verify-full";
  expect(databaseUrl.parse(remote)).toBe(remote);
});

test.each([
  undefined,
  "",
  "   ",
  "not-a-url",
  "file:auth.sqlite",
  "http://localhost/db",
  "postgres://localhost/",
  "postgresql://agents:sample@db.example.org/agents",
  "postgresql://agents:sample@db.example.org/agents?sslmode=disable",
  local + "?host=other.example.org",
])("rejects missing or unsafe database configuration %#", (input) => {
  expect(databaseUrl.safeParse(input).success).toBe(false);
  expect(testDatabaseUrl.safeParse(input).success).toBe(false);
});

test("tests require a dedicated database with a test suffix", () => {
  expect(testDatabaseUrl.safeParse(local).success).toBe(false);
  expect(testDatabaseUrl.safeParse(local + "_test").success).toBe(true);
});
