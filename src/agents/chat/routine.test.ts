import { expect, test } from "bun:test";

import { describeRoutine } from "./routine";

test("the last routine is told with the day and time of Brasília", () => {
  const now = new Date("2027-01-02T15:00:00Z");
  const at = (started: string, status: "done" | "failed") =>
    describeRoutine({ started, status }, now);
  expect(at("2027-01-02T11:00:00Z", "done")).toBe("Rotina de hoje, 08:00: concluída");
  expect(at("2027-01-02T02:30:00Z", "failed")).toBe("Rotina de 01/01, 23:30: falhou");
});
