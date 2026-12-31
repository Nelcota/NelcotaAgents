import { expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { randomCast, starter } from "../cast/design";
import { design } from "../model";
import { flower } from "./design";
import { readLook } from "./stored";
import { Mascot } from "./toy";

const legacy = {
  body: "plush",
  shape: "round",
  ears: "bear",
  mood: "calm",
  muzzle: "teddy",
  ornament: "bow",
  patch: "heart",
  fur: "#d79b67",
  trim: "#e86b73",
};
const classic = { body: "orbit", color: "iris", mood: "happy" };

test("the cast and saved flowers are accepted for new saves, but not older designs", () => {
  expect(design.safeParse(legacy).success).toBe(false);
  expect(design.safeParse(classic).success).toBe(false);
  expect(design.parse(flower)).toEqual(flower);
  for (let i = 0; i < 20; i += 1) {
    expect(design.safeParse(randomCast()).success).toBe(true);
  }
});

test("previous designs keep their colors and matching accessories", () => {
  expect(readLook(classic)).toEqual({ ...flower, fur: "#b89aff" });
  expect(readLook(legacy)).toEqual({
    ...flower,
    fur: legacy.fur,
    hat: "none",
    extra: "bow",
    colors: { bow: legacy.trim },
  });
  expect(readLook({ ...legacy, ornament: "none" })).toMatchObject({ extra: "heart" });
});

test("saved flowers and cast members open exactly as they were stored", () => {
  const crowned = { ...flower, hat: "crown", colors: { crown: "#112233" } } as const;
  expect(readLook(crowned)).toEqual(crowned);
  expect(readLook({ ...starter, tool: "book" })).toEqual({ ...starter, tool: "book" });
  expect(readLook({ ...starter, tool: "../book" })).toEqual(flower);
});

test("invalid legacy data falls back to the default flower", () => {
  for (const invalid of [
    { fur: "url(https://example.org)" },
    { trim: "red" },
    { cheeks: "<svg/>" },
    { ears: "missing" },
    { extra: true },
  ]) {
    expect(readLook({ ...legacy, ...invalid })).toEqual(flower);
  }
});

test("the gallery renders one canvas for each old and new design", () => {
  const html = renderToStaticMarkup(
    <>
      <Mascot look={readLook(legacy)} />
      <Mascot look={readLook(classic)} />
      <Mascot look={flower} />
      <Mascot look={starter} />
    </>,
  );
  expect(html.match(/<canvas/g)).toHaveLength(4);
  expect(html).not.toContain("<svg");
});
