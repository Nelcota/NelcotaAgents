import { expect, test } from "bun:test";

import { flower } from "../flower/design";
import { design } from "../model";
import { bodies, castDesign, castFrom, details, hats, starter, tools } from "./design";
import { layoutOf, type Piece } from "./layout";
import { castUrl, darkEyes } from "./paint";

const combinations = bodies.flatMap((body) =>
  hats.flatMap((hat) =>
    details.flatMap((detail) => tools.map((tool) => ({ ...starter, body, hat, detail, tool }))),
  ),
);

function endOf(piece: Piece | undefined) {
  return piece === undefined ? 0 : piece.x + piece.width / 2;
}

test("every body accepts every hat, detail and tool", () => {
  for (const look of combinations) {
    expect(design.parse(look)).toEqual(look);
  }
});

test("rejects unknown pieces, unsafe colors and extra fields", () => {
  const invalid = [
    { body: "../flora" },
    { fur: "red" },
    { accent: "url(https://example.com)" },
    { hat: "crown" },
    { detail: "book" },
    { tool: "beret" },
    { colors: {} },
  ];
  for (const fields of invalid) {
    expect(castDesign.safeParse({ ...starter, ...fields }).success).toBe(false);
  }
});

test("a flower that changes keeps its color and the pieces that still exist", () => {
  const saved = {
    ...flower,
    fur: "#112233",
    hat: "cap",
    eyewear: "round",
    colors: { cap: "#445566" },
  } as const;
  expect(castFrom(saved)).toEqual({
    ...starter,
    fur: "#112233",
    accent: "#445566",
    hat: "cap",
    detail: "glasses",
  });
  expect(castFrom({ ...flower, hat: "crown", audio: "earmuffs" }).hat).toBe("headphones");
  expect(castFrom({ ...flower, hat: "none", extra: "heart" })).toEqual(starter);
});

test("eyes stay on the face and the tool stays inside the frame in every combination", () => {
  for (const look of combinations) {
    const { body, eyes, tool } = layoutOf(look);
    expect(eyes.x - eyes.gap - eyes.width / 2).toBeGreaterThan(body.x - body.width / 2);
    expect(eyes.x + eyes.gap + eyes.width / 2).toBeLessThan(body.x + body.width / 2);
    expect(endOf(tool)).toBeLessThanOrEqual(100);
  }
});

test("the star of the low cat is not hidden by the yarn of a failure", () => {
  const yarnEnd = 27;
  const [star] = layoutOf({ ...starter, body: "amora", detail: "star" }).worn;
  expect(Number(star?.x) - Number(star?.width) / 2).toBeGreaterThan(yarnEnd);
});

test("glasses leave room for the eyes inside each lens", () => {
  for (const body of bodies) {
    const { eyes, rims } = layoutOf({ ...starter, body, detail: "glasses" });
    expect(eyes.width / 0.28).toBeLessThan(Number(rims?.width));
    expect(rims?.x).toBe(eyes.x);
  }
});

test("eyes switch to graphite only when cream would be hard to see", () => {
  expect(darkEyes("#ffc300")).toBe(true);
  expect(darkEyes("#ffffff")).toBe(true);
  expect(darkEyes("#00975f")).toBe(false);
  expect(darkEyes("#000000")).toBe(false);
});

test("every image of the cast is available locally as WebP", async () => {
  const eyes = ["pill", "arch", "bar"].flatMap((name) => [`eye-${name}`, `eye-${name}-dark`]);
  const effects = ["badge", "yarn", "zz", "battery"];
  const props = ["sheet", "tick", "coin"];
  const drawn = [...bodies, ...hats, ...details, ...tools, ...eyes, ...effects, ...props];
  // "none" draws nothing, and the star detail uses the badge.
  const names = new Set<string>(drawn);
  names.delete("none");
  names.delete("star");
  await Promise.all(
    [...names].map(async (name) => {
      const header = await Bun.file("public" + castUrl(name))
        .slice(8, 12)
        .text();
      expect(header).toBe("WEBP");
    }),
  );
});
