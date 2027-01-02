import { expect, test } from "bun:test";

import { resultOf } from "./outcome";
import { invalidLink, type Mode, unconfirmed } from "./submission";

const reset = "x".repeat(24);
const confirm = "aaa.bbb.ccc";

test("a finished request ends in its own message, and signing in or out leaves the page", () => {
  const ends = (mode: Mode, token = "") => resultOf(mode, token, null, true);

  expect(ends("register")).toBe("register");
  expect(ends("recover")).toBe("recover");
  expect(ends("reset", reset)).toBe("reset");
  expect(ends("confirm", confirm)).toBeNull();
  expect(ends("login")).toBeNull();
  expect(ends("account")).toBeNull();
});

test("a bad link explains how to get another one of the same kind", () => {
  expect(resultOf("reset", "", null, false)).toBe("invalid");
  expect(resultOf("reset", reset, invalidLink, false)).toBe("invalid");
  expect(resultOf("confirm", "", null, false)).toBe("expired");
  expect(resultOf("confirm", confirm, invalidLink, false)).toBe("expired");
});

test("signing in before confirming shows the confirmation message, and other errors stay in the form", () => {
  const wrong = { field: "password", message: "Senha incorreta." } as const;

  expect(resultOf("login", "", unconfirmed, false)).toBe("unconfirmed");
  expect(resultOf("login", "", wrong, false)).toBeNull();
});
