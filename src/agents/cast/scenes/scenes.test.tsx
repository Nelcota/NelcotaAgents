import { expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { Actor } from "../actor";
import { starter, tools } from "../design";
import { castUrl } from "../paint";
import { confetti, scenes, thoughts } from "./parts";

const styles = await Bun.file(import.meta.dir + "/scenes.css").text();
const stories = Object.values(scenes);

test("every tool has a scene with pictures that exist", async () => {
  expect(["none", ...Object.keys(scenes)].toSorted()).toEqual([...tools].toSorted());

  const images = new Set(stories.flatMap(({ pictures }) => pictures.map(({ image }) => image)));
  const found = await Promise.all(
    [...images, "tick", "badge"].map((image) => Bun.file("public" + castUrl(image)).exists()),
  );
  expect(found).not.toContain(false);
});

test("every part and picture has its own style", () => {
  const names = stories.flatMap(({ parts, pictures }) => [...parts, ...pictures]);
  const missing = [...names, ...thoughts].filter(({ name }) => !styles.includes(`.scene-${name}`));
  expect(missing).toEqual([]);
});

test("the shared animation never outweighs the one that each part names", () => {
  const shared = styles.split("animation: var(--scene-time)")[0]?.split("}").at(-1);
  expect(shared).toMatch(/:where\(\.scene-prop i, \.scene-prop canvas, [^)]*\) \{\s*$/);

  const animated = stories.flatMap(({ parts }) => parts).filter(({ delay }) => delay !== undefined);
  const unnamed = animated.filter(
    ({ name }) => !new RegExp(`\\.scene-${name} \\{\\s*animation-name:`).test(styles),
  );
  expect(unnamed).toEqual([]);
});

test("each story ends before the rest that separates two loops", () => {
  const delays = stories.flatMap(({ parts }) => parts.map(({ delay = 0 }) => delay));
  expect(Math.max(...delays)).toBeLessThanOrEqual(2700);
  expect(styles).toContain("--scene-time: 5.4s");
});

test("the celebration plays once and the scenes stop with reduced motion", () => {
  const [still, moving] = styles.split("@media (prefers-reduced-motion: no-preference)");
  expect(still).not.toMatch(/animation/);
  expect(moving).toMatch(/\.scene-seal \{\s*animation: scene-seal 500ms 780ms [^;]*both;/);
  expect(confetti.every(({ y }) => y <= 0)).toBe(true);
});

test("a character without a tool thinks while it works, and nothing plays when it is idle", () => {
  const thinking = renderToStaticMarkup(<Actor look={starter} mood="working" />);
  expect(thinking).toContain('data-scene="none"');
  expect(thinking).toContain("scene-idea");

  const idle = renderToStaticMarkup(<Actor look={{ ...starter, tool: "book" }} mood="idle" />);
  expect(idle).not.toContain("data-scene");
  expect(idle).not.toContain("scene-");
});
