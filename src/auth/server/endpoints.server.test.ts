import { expect, test } from "bun:test";

import { isAuthRequest } from "./endpoints.server";

test("session lookup is read-only", () => {
  expect(isAuthRequest("GET", "/api/auth/get-session")).toBe(true);
  expect(isAuthRequest("POST", "/api/auth/get-session")).toBe(false);
});

test.each([
  "sign-in/email",
  "sign-up/email",
  "sign-out",
  "request-password-reset",
  "reset-password",
  "check-reset-link",
  "check-confirmation-link",
  "confirm-email",
  "send-verification-email",
  "update-user",
  "change-password",
  "revoke-other-sessions",
])("only POST can reach %s", (path) => {
  expect(isAuthRequest("POST", `/api/auth/${path}`)).toBe(true);
  expect(isAuthRequest("GET", `/api/auth/${path}`)).toBe(false);
  expect(isAuthRequest("DELETE", `/api/auth/${path}`)).toBe(false);
});

test("unknown paths and look-alike prefixes stay outside the auth handler", () => {
  expect(isAuthRequest("GET", "/api/auth/admin/list-users")).toBe(false);
  expect(isAuthRequest("POST", "/api/auth/admin/set-role")).toBe(false);
  expect(isAuthRequest("POST", "/api/auth/admin/ban-user")).toBe(false);
  expect(isAuthRequest("GET", "/api/auth/list-sessions")).toBe(false);
  expect(isAuthRequest("POST", "/api/auth/change-email")).toBe(false);
  expect(isAuthRequest("GET", "/api/auth/verify-email")).toBe(false);
  expect(isAuthRequest("POST", "/api/auth-extra/sign-in/email")).toBe(false);
  expect(isAuthRequest("POST", "/sign-in/email")).toBe(false);
});
