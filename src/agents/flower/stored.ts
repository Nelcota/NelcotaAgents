import { z } from "zod";

import { castDesign, isCast } from "../cast/design";
import type { Look } from "../model";
import { dye, type Flower, flower, flowerDesign } from "./design";

const palette = {
  mint: "#55e4a8",
  apricot: "#ffab57",
  iris: "#b89aff",
  ocean: "#64cdfd",
  rose: "#ff97b4",
  lemon: "#ffdc54",
};

const classic = z.strictObject({
  body: z.enum(["orbit", "sprout", "ember"]),
  color: z.enum(["mint", "apricot", "iris", "ocean", "rose", "lemon"]),
  mood: z.enum(["calm", "happy", "focused"]),
});

const plush = z.strictObject({
  body: z.literal("plush"),
  shape: z.enum(["round", "bean", "pillow"]),
  ears: z.enum(["bear", "bunny", "cat", "pup", "none"]),
  mood: z.enum(["calm", "happy", "wink", "dreamy", "focused"]),
  muzzle: z.enum(["teddy", "kitten", "beak", "smile"]),
  ornament: z.enum(["none", "bow", "scarf", "sprout", "crown"]),
  patch: z.enum(["none", "heart", "star", "flower"]),
  fur: dye,
  trim: dye,
  cheeks: dye.optional(),
});

const saved = z.discriminatedUnion("body", [castDesign, flowerDesign, classic, plush]);
export type StoredLook = z.infer<typeof saved>;

// Read older rows without changing the stored appearance until the agent is saved.
export function readLook(value: unknown): Look {
  const result = saved.safeParse(value);
  if (!result.success) {
    return flower;
  }

  const look = result.data;
  if (look.body === "flower" || isCast(look)) {
    return look;
  }

  if (look.body !== "plush") {
    return { ...flower, fur: palette[look.color] };
  }

  const patch = look.patch === "flower" ? "none" : look.patch;
  const extra = look.ornament === "bow" ? "bow" : patch;
  const hat = look.ornament === "crown" ? "crown" : "none";
  const colors: Flower["colors"] = {};
  if (hat !== "none") {
    colors[hat] = look.trim;
  }

  if (extra !== "none") {
    colors[extra] = look.trim;
  }

  return { ...flower, fur: look.fur, hat, extra, colors };
}
