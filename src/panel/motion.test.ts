import { expect, test } from "bun:test";

const styles = await Bun.file(import.meta.dir + "/motion.css").text();

test("a confirmation has no exit animation, so its button cannot be pressed after canceling", () => {
  const found = styles.matchAll(/[^{}]*\[data-state="closed"\][^{}]*\{\s*animation:/g);
  const leaving = [...found].map(([rule]) => rule);

  expect(leaving.length).toBeGreaterThan(0);
  expect(leaving.filter((rule) => rule.includes(".session-details"))).toEqual([]);
});
