import { z } from "zod";

import { colorOf, dye, type Flower, petals } from "../flower/design";

export const bodies = ["flora", "bento", "nino", "tico", "caco", "amora"] as const;
export const hats = ["none", "beret", "beanie", "newsboy", "cap", "headphones"] as const;
export const details = ["none", "glasses", "star", "bow"] as const;
export const tools = [
  "none",
  "calendar",
  "book",
  "clapper",
  "pencil",
  "magnifier",
  "calculator",
  "megaphone",
  "laptop",
] as const;

export const accents = [
  ["Tijolo", "#b94b36"],
  ["Cereja", "#b83e55"],
  ["Mostarda", "#d79a2b"],
  ["Petróleo", "#286b68"],
  ["Marinho", "#2b4a6b"],
  ["Índigo", "#594d91"],
  ["Ameixa", "#5a4080"],
  ["Grafite", "#4a4650"],
] as const;

export const castDesign = z.strictObject({
  body: z.enum(bodies),
  fur: dye,
  accent: dye,
  hat: z.enum(hats),
  detail: z.enum(details),
  tool: z.enum(tools),
});

export type CastLook = z.infer<typeof castDesign>;
export type Body = CastLook["body"];

export const starter: CastLook = {
  body: "flora",
  fur: petals[0][1],
  accent: accents[0][1],
  hat: "none",
  detail: "none",
  tool: "none",
};

export function isCast(look: { body: string }): look is CastLook {
  return bodies.some((body) => body === look.body);
}

// The headwear and details that were not redrawn have no counterpart, so they are left out.
export function castFrom(look: Flower): CastLook {
  const audio = look.audio ?? "none";
  const hat = hats.find((piece) => piece === look.hat) ?? "none";
  const detail = details.find((piece) => piece === look.extra) ?? "none";
  const glasses = (look.eyewear ?? "none") !== "none";

  return {
    ...starter,
    fur: look.fur,
    accent: look.hat === "none" ? starter.accent : colorOf(look, look.hat),
    hat: hat === "none" && audio !== "none" ? "headphones" : hat,
    detail: glasses && detail === "none" ? "glasses" : detail,
  };
}

// Each option draws a number and the highest wins, so none is favored by rounding.
function pick<T extends readonly [unknown, ...unknown[]]>(options: T): T[number] {
  const draws = crypto.getRandomValues(new Uint32Array(options.length));

  return options[draws.indexOf(Math.max(...draws))] ?? options[0];
}

export function randomCast(): CastLook {
  return {
    body: pick(bodies),
    fur: pick(petals)[1],
    accent: pick(accents)[1],
    hat: pick(hats),
    detail: pick(details),
    tool: pick(tools),
  };
}
