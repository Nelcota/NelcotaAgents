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
] as const;
export const threads = [
  ["Grafite", "#39363e"],
  ["Marinho", "#264076"],
  ["Cereja", "#d6374c"],
  ["Musgo", "#346c53"],
  ["Café", "#894e32"],
  ["Mel", "#ecac33"],
  ["Creme", "#ffebc8"],
  ["Rosa", "#ed82a6"],
  ["Violeta", "#895dcc"],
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
  fabric: threads[0][1],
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

export function recolor(look: Flower, piece: Accessory, hex: string): Flower {
  return { ...look, colors: { ...look.colors, [piece]: hex } };
}

function pick<T extends readonly [unknown, ...unknown[]]>(options: T): T[number] {
  return (
    options[(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % options.length] ?? options[0]
  );
}

export function randomFlower(): Flower {
  const hat = pick(hats);
  const glasses = pick(eyewear);
  const extra = pick(extras);
  const sound = pick(audio);
  const colors: Flower["colors"] = {};
  for (const item of [hat, glasses, extra, sound]) {
    if (item !== "none") {
      colors[item] = pick(threads)[1];
    }
  }

  return {
    body: "flower",
    fur: pick(petals)[1],
    fabric: flower.fabric,
    hat,
    extra,
    eyewear: glasses,
    audio: sound,
    colors,
  };
}
