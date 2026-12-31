import { z } from "zod";

export const dye = z.string().regex(/^#[0-9a-f]{6}$/i);

export const hats = [
  "none",
  "newsboy",
  "beret",
  "cap",
  "beanie",
  "crown",
  "bucket",
  "tophat",
] as const;
export const eyewear = ["none", "round", "shades", "hearts"] as const;
export const audio = ["none", "headphones", "earmuffs"] as const;
export const extras = ["none", "bow", "star", "heart"] as const;
const accessory = z.enum([...hats, ...eyewear, ...audio, ...extras]).exclude(["none"]);
export type Accessory = z.infer<typeof accessory>;
export const petals = [
  ["Amarelo", "#ffc300"],
  ["Azul-céu", "#29adfa"],
  ["Caramelo", "#c37939"],
  ["Esmeralda", "#00975f"],
  ["Menta", "#bbed96"],
  ["Tangerina", "#ff7900"],
  ["Rosa", "#ff99bf"],
  ["Lilás", "#be9efa"],
  ["Uva", "#7b4f93"],
] as const;
export const flowerDesign = z.strictObject({
  body: z.literal("flower"),
  fur: dye,
  hat: z.enum(hats),
  fabric: dye,
  extra: z.enum(extras),
  eyewear: z.enum(eyewear).optional(),
  audio: z.enum(audio).optional(),
  colors: z.partialRecord(accessory, dye).optional(),
});

export type Flower = z.infer<typeof flowerDesign>;

export const flower: Flower = {
  body: "flower",
  fur: petals[0][1],
  hat: "newsboy",
  fabric: "#39363e",
  extra: "none",
};

const defaults: Partial<Record<Accessory, string>> = {
  crown: "#ecac33",
  beanie: "#d6374c",
  bucket: "#ffebc8",
  round: "#39363e",
  shades: "#39363e",
  hearts: "#d6374c",
  headphones: "#264076",
  earmuffs: "#ed82a6",
  bow: "#d6374c",
  star: "#ecac33",
  heart: "#d6374c",
};

export function colorOf(look: Flower, piece: Accessory) {
  return look.colors?.[piece] ?? defaults[piece] ?? look.fabric;
}
