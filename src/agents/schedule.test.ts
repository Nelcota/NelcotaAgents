import { expect, test } from "bun:test";

import { describeDays, describeSlot, previewRun, weekdays, workdays } from "./schedule";

const all = weekdays.map(({ day }) => day);

test.each([
  [[], "Sob demanda"],
  [all, "Todos os dias"],
  [workdays, "Segunda a sexta"],
  [[1], "Toda segunda"],
  [[6], "Todo sábado"],
  [[7], "Todo domingo"],
  [[1, 3, 5], "Seg, Qua, Sex"],
  [[2, 3, 4, 5, 6], "Ter, Qua, Qui, Sex, Sáb"],
])("describes the days %p as %s", (days, text) => {
  expect(describeDays(days)).toBe(text);
});

// 2026-12-30 is a Wednesday. At 01:30 UTC it is still Tuesday night in Brasília.
test.each([
  ["2026-12-30T21:00:00.000Z", "2026-12-30T12:00:00.000Z", "Hoje às 18:00"],
  ["2026-12-31T12:00:00.000Z", "2026-12-30T12:00:00.000Z", "Amanhã às 09:00"],
  ["2027-01-04T11:00:00.000Z", "2026-12-30T12:00:00.000Z", "Segunda às 08:00"],
  ["2026-12-30T12:00:00.000Z", "2026-12-30T01:30:00.000Z", "Amanhã às 09:00"],
  ["2027-01-06T12:00:00.000Z", "2026-12-30T13:00:00.000Z", "Quarta às 09:00"],
])("describes the slot %s seen at %s as %s", (slot, now, text) => {
  expect(describeSlot(slot, now)).toBe(text);
});

test("previews the next run in Brasília time, skipping a time that has passed", () => {
  const morning = new Date("2026-12-30T12:00:00.000Z");

  expect(previewRun([3], "18:00", morning)).toBe("quarta-feira, 30 de dezembro, às 18:00");
  expect(previewRun([3], "09:00", morning)).toBe("quarta-feira, 6 de janeiro, às 09:00");
  expect(previewRun([1], "08:00", morning)).toBe("segunda-feira, 4 de janeiro, às 08:00");
  expect(previewRun([], "08:00", morning)).toBeNull();
});
