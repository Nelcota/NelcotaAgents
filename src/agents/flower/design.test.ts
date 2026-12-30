import { expect, test } from "bun:test";

import { design } from "../model";
import {
  audio,
  colorOf,
  extras,
  eyewear,
  flower,
  flowerDesign,
  hats,
  petals,
  randomFlower,
  recolor,
} from "./design";
import { imageUrl } from "./render";

test("flowers support every hat and accessory, including a bare head", () => {
  for (const hat of hats) {
    for (const extra of extras) {
      for (const [, fur] of petals) {
        const custom = { ...flower, fur, hat, extra, fabric: "#abcd01" };
        expect(design.parse(custom)).toEqual(custom);
      }
    }
  }
});

test("each accessory remembers its own dye without changing old flowers", () => {
  const original = { ...flower, fabric: "#235eca" };
  const painted = recolor(recolor(original, "cap", "#112233"), "round", "#ccbbaa");
  const restored = flowerDesign.parse({
    ...recolor(painted, "beanie", "#2255ff"),
    audio: "headphones",
    hat: "beanie",
    extra: "heart",
    eyewear: "round",
  });

  expect(colorOf(restored, "cap")).toBe("#112233");
  expect(colorOf(restored, "round")).toBe("#ccbbaa");
  expect(colorOf(restored, "beanie")).toBe("#2255ff");
  expect(colorOf(restored, "beret")).toBe(original.fabric);
  expect(original.colors).toBeUndefined();
  expect(design.parse(original)).toEqual(original);
  expect(design.safeParse(randomFlower()).success).toBe(true);
});

test("rejects invalid colors, unknown layers and extra fields", () => {
  const invalid = [
    { fur: "#000" },
    { fabric: "transparent" },
    { hat: "../cap" },
    { eyewear: "headphones" },
    { audio: "cap" },
    { colors: { none: "#aabbcc" } },
    { colors: { fake: "#aabbcc" } },
    { colors: { round: "url(https://example.com)" } },
    { extra: "https://example.com" },
    { url: "" },
  ];
  for (const fields of invalid) {
    expect(design.safeParse({ ...flower, ...fields }).success).toBe(false);
  }
});

test("all flower layers are available locally as WebP images", async () => {
  const layers = ["base", ...hats, ...eyewear, ...audio, ...extras] as const;
  await Promise.all(
    layers
      .filter((piece) => piece !== "none")
      .map(async (piece) => {
        const header = await Bun.file("public" + imageUrl(piece))
          .slice(8, 12)
          .text();
        expect(header).toBe("WEBP");
      }),
  );
});
