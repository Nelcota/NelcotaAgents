import { expect, test } from "bun:test";

import { answerFailure, lostConnection, requestFailure } from "./failure";

test("no internet, a slow answer and a server failure have different messages", () => {
  const messages = [
    requestFailure(new TypeError("Failed to fetch")),
    requestFailure(new DOMException("Timed out", "TimeoutError")),
    answerFailure(500),
    answerFailure(429),
  ];

  expect(messages[0]).toContain("internet");
  expect(messages[1]).toContain("demorou");
  expect(messages[2]).toContain("nosso lado");
  expect(messages[3]).toContain("Aguarde");
});

test.each(["Failed to fetch", "NetworkError when attempting to fetch resource.", "Load failed"])(
  "recognizes a lost connection in the words of the browser: %s",
  (message) => {
    expect(lostConnection(new TypeError(message))).toBe(true);
  },
);

test("a defect of the page is not a lost connection", () => {
  expect(lostConnection(new TypeError("x is not a function"))).toBe(false);
  expect(lostConnection(new Error("Failed to fetch"))).toBe(false);
});

test("a request ended by its own time limit counts as slow", async () => {
  const signal = AbortSignal.timeout(1);
  await new Promise((resolve) => signal.addEventListener("abort", resolve));

  expect(requestFailure(signal.reason)).toContain("demorou");
});
