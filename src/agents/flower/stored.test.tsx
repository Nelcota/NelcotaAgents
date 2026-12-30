import { expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { design } from "../model";
import { flower, randomFlower } from "./design";
import { asFlower } from "./stored";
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

test("only flowers are accepted for new saves, including randomized designs", () => {
  expect(design.safeParse(legacy).success).toBe(false);
  expect(design.safeParse(classic).success).toBe(false);
  expect(design.parse(randomFlower()).body).toBe("flower");
});

test("previous designs keep their colors and matching accessories", () => {
  expect(asFlower(classic)).toEqual({ ...flower, fur: "#b89aff" });
  expect(asFlower(legacy)).toEqual({
    ...flower,
    fur: legacy.fur,
    hat: "none",
    extra: "bow",
    colors: { bow: legacy.trim },
  });
  expect(asFlower({ ...legacy, ornament: "none" }).extra).toBe("heart");
});

test("invalid legacy data falls back to the default flower", () => {
  for (const invalid of [
    { fur: "url(https://example.org)" },
    { trim: "red" },
    { cheeks: "<svg/>" },
    { ears: "missing" },
    { extra: true },
  ]) {
    expect(asFlower({ ...legacy, ...invalid })).toEqual(flower);
  }
});

test("the gallery renders a flower canvas for each old and new design", () => {
  const html = renderToStaticMarkup(
    <>
      <Mascot look={asFlower(legacy)} />
      <Mascot look={asFlower(classic)} />
      <Mascot look={flower} />
    </>,
  );
  expect(html.match(/<canvas/g)).toHaveLength(3);
  expect(html).not.toContain("<svg");
});
