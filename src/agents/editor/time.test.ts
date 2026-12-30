import { expect, test } from "bun:test";

import { HOURS, MINUTES, parseTime, splitTime, turn, typeDigit } from "./time";

test.each([
  ["18:37", "18:37"],
  ["1837", "18:37"],
  ["7h05", "07:05"],
  [" 7:05 ", "07:05"],
  ["00:00", "00:00"],
  ["23:59", "23:59"],
])("reads %s as %s", (text, time) => {
  expect(parseTime(text)).toBe(time);
});

test.each(["", "24:00", "12:60", "7", "7:5", "abc", "18:37:00"])("refuses %p", (text) => {
  expect(parseTime(text)).toBeNull();
});

test("the wheel turns past both ends", () => {
  expect(turn(23, 1, HOURS)).toBe(0);
  expect(turn(0, -1, HOURS)).toBe(23);
  expect(turn(5, -10, MINUTES)).toBe(55);
  expect(turn(59, 121, MINUTES)).toBe(0);
});

test("typing completes an hour with two digits or with one that cannot continue", () => {
  expect(typeDigit("", "1", HOURS)).toEqual({ typed: "1", value: 1, complete: false });
  expect(typeDigit("1", "8", HOURS)).toEqual({ typed: "", value: 18, complete: true });
  expect(typeDigit("", "7", HOURS)).toEqual({ typed: "", value: 7, complete: true });
  expect(typeDigit("2", "9", HOURS)).toEqual({ typed: "", value: 9, complete: true });
  expect(typeDigit("", "5", MINUTES)).toEqual({ typed: "5", value: 5, complete: false });
});

test("splits a time in numbers", () => {
  expect(splitTime("08:05")).toEqual({ hour: 8, minute: 5 });
});
