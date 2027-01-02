import { expect, test } from "bun:test";

import { prepareSubmission } from "./submission";

const token = "123456789012345678901234";
const email = "jo@example.org";
const password = "  Test phrase  ";

function formValues() {
  const values = new FormData();
  values.set("email", ` ${email} `);
  values.set("password", password);

  return values;
}

test("login and registration trim the email but keep password spaces", () => {
  const values = formValues();
  values.set("rememberMe", "true");

  expect(prepareSubmission("login", values, "")).toEqual({
    mode: "login",
    body: { email, password },
  });
  expect(prepareSubmission("register", values, "")).toEqual({
    mode: "register",
    body: { email, password },
  });
});

test("recovery sends only the address, and sign-out uses no form fields", () => {
  const values = formValues();

  expect(prepareSubmission("recover", values, "")).toEqual({ mode: "recover", body: { email } });
  expect(prepareSubmission("account", values, "")).toEqual({ mode: "account" });
});

test("login identifies the first field requiring correction", () => {
  const values = new FormData();

  expect(prepareSubmission("login", values, "")).toMatchObject({ field: "email" });
  values.set("email", email);
  expect(prepareSubmission("login", values, "")).toMatchObject({ field: "password" });
  values.set("password", "        ");
  expect(prepareSubmission("login", values, "")).toMatchObject({ field: "password" });
});

test("a password outside the limits says only the limit that was missed", () => {
  const values = formValues();
  values.set("password", "x".repeat(7));
  expect(prepareSubmission("register", values, "")).toMatchObject({
    message: "Use pelo menos 8 caracteres.",
  });
  values.set("password", "x".repeat(129));
  expect(prepareSubmission("register", values, "")).toMatchObject({
    message: "Use no máximo 128 caracteres.",
  });
});

test("a confirmation needs a valid link and the password", () => {
  const values = formValues();
  const link = "aaa.bbb.ccc";
  expect(prepareSubmission("confirm", values, "bad")).toMatchObject({ field: "token" });
  expect(prepareSubmission("confirm", values, link)).toEqual({
    mode: "confirm",
    body: { token: link, password },
  });
  values.set("password", "");
  expect(prepareSubmission("confirm", values, link)).toMatchObject({ field: "password" });
});

test("reset distinguishes invalid links, passwords and confirmation", () => {
  const values = formValues();
  values.set("password", "short");
  expect(prepareSubmission("reset", values, "bad")).toMatchObject({ field: "token" });
  expect(prepareSubmission("reset", values, token)).toMatchObject({ field: "password" });
  values.set("password", password);
  values.set("confirm", password.trim());
  expect(prepareSubmission("reset", values, token)).toMatchObject({ field: "confirm" });
  values.set("confirm", password);
  expect(prepareSubmission("reset", values, token)).toEqual({
    mode: "reset",
    body: { token, newPassword: password },
  });
});
