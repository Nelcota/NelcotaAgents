import type { CastLook } from "../design";

export type Part = {
  name: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  turn?: number;
  delay?: number;
  tone?: "accent" | "gold" | "coal" | "cream";
};
export type Picture = { image: string; name: string; dye: "felt" | "none" };
type Scene = { width?: number; pictures: readonly Picture[]; parts: readonly Part[] };
export type SceneTool = Exclude<CastLook["tool"], "none">;

const tones = ["accent", "gold", "coal"] as const;

// Positions are percentages of the tool's own drawing. Delays follow the story, in milliseconds.
const days: Part[] = [
  [39.7, 47.8],
  [75.4, 50],
  [19.7, 62.5],
  [54.8, 64.9],
  [34.6, 79.9],
  [70.7, 82],
].map(([left = 0, top = 0], index) => ({
  name: "day",
  left,
  top,
  delay: 600 + index * 270,
  tone: tones[index % tones.length] ?? "accent",
}));

const paragraphs: Part[] = [
  [14, 24, 26],
  [13, 36, 28],
  [14, 48, 20],
  [57, 18, 27],
  [57, 30, 24],
  [57, 42, 28],
].map(([left = 0, top = 0, width = 0], index) => ({
  name: "paragraph",
  left,
  top,
  width,
  turn: index < 3 ? 9 : -9,
}));

const strokes: Part[] = [
  [30, 42, 650],
  [43, 54, 1140],
  [56, 50, 1630],
  [69, 30, 2110],
].map(([top = 0, width = 0, delay = 0]) => ({ name: "stroke", top, width, delay, tone: "coal" }));

const presses: Part[] = [
  [23.8, 42.8, 600],
  [40.7, 59.2, 950],
  [55.3, 45.8, 1300],
  [48.4, 75.7, 1650],
].flatMap(([left = 0, top = 0, delay = 0], index): Part[] => [
  { name: "key", left, top, delay },
  { name: "digit", left: 33 + index * 11, delay, tone: "cream" },
]);

const shouts: Part[] = [450, 1200, 1950].flatMap((delay): Part[] => [
  { name: "arc", left: 62, top: 18, width: 36, delay },
  { name: "arc", left: 74, top: 8, width: 56, delay: delay + 110 },
]);

const code: Part[] = [
  [34, 18, 24],
  [34, 27, 38],
  [40, 36, 29],
  [40, 45, 21],
  [34, 53, 16],
].map(([left = 0, top = 0, width = 0], index) => ({
  name: "code",
  left,
  top,
  width,
  delay: 560 + index * 380,
  tone: index % 2 === 0 ? "accent" : "coal",
}));

const sparks: Part[] = [1215, 1970].flatMap((delay): Part[] => [
  { name: "spark", left: 74, turn: -2, delay },
  { name: "spark", left: 86, turn: 20, delay },
  { name: "spark", left: 98, turn: 42, delay },
]);

const tool = (image: SceneTool): Picture => ({ image, name: "whole", dye: "felt" });

export const scenes: Record<SceneTool, Scene> = {
  calendar: { pictures: [tool("calendar")], parts: days },
  book: {
    pictures: [tool("book")],
    parts: [
      ...paragraphs,
      { name: "page", delay: 650 },
      { name: "page", delay: 1450 },
      { name: "page", delay: 2250 },
    ],
  },
  clapper: {
    pictures: [
      { image: "clapper", name: "slate", dye: "felt" },
      { image: "clapper", name: "arm", dye: "felt" },
    ],
    parts: sparks,
  },
  pencil: {
    width: 24,
    pictures: [
      { image: "sheet", name: "whole", dye: "felt" },
      { image: "pencil", name: "pen", dye: "felt" },
    ],
    parts: strokes,
  },
  magnifier: { pictures: [tool("magnifier")], parts: [] },
  calculator: {
    pictures: [{ image: "coin", name: "coin", dye: "none" }, tool("calculator")],
    parts: presses,
  },
  megaphone: { pictures: [tool("megaphone")], parts: shouts },
  laptop: { pictures: [tool("laptop")], parts: code },
};

// Without a tool the character thinks. These positions are percentages of the whole frame.
export const thoughts: readonly Part[] = [
  { name: "bubble", left: 74, top: 24, width: 3.4, delay: 500, tone: "cream" },
  { name: "bubble", left: 80, top: 16, width: 5, delay: 720, tone: "cream" },
  { name: "bubble", left: 87, top: 6, width: 7.4, delay: 940, tone: "cream" },
];

const PIECES = 16;
const confettiTones = ["accent", "gold", "cream"] as const;

export const confetti = Array.from({ length: PIECES }, (_, index) => {
  const angle = Math.PI * (1.04 + (index / (PIECES - 1)) * 0.92);
  const reach = 34 + (index % 3) * 7;

  return {
    tone: confettiTones[index % confettiTones.length] ?? "accent",
    x: Math.round(Math.cos(angle) * reach),
    y: Math.round(Math.sin(angle) * reach * 0.82),
    turn: index * 47,
  };
});
