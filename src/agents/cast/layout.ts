import type { Body, CastLook } from "./design";

// Everything is placed in a square frame of 100 by 100, so every size shares one composition.
const GROUND = 93;
const CENTER = 50;
const CENTER_WITH_TOOL = 46;
const EYE_HEIGHT = 2.2;

type Point = readonly [x: number, y: number];
export type Piece = {
  image: string;
  dye: "fur" | "accent" | "felt" | "none";
  x: number;
  y: number;
  width: number;
  anchor: Point;
  turn: number;
};

type Figure = {
  width: number;
  tall: number;
  headroom: number;
  eyes: { at: Point; gap: number; size: number };
  brow: { at: Point; width: number; turn: number };
  ears: { at: Point; width: number };
  chest: Point;
  star?: Point;
  foot: number;
};

// Points and widths inside a figure are percentages of its own body.
const figures: Record<Body, Figure> = {
  flora: {
    width: 74,
    tall: 1.025,
    headroom: 0.92,
    eyes: { at: [47, 47], gap: 5.9, size: 4.7 },
    brow: { at: [50, 23], width: 50, turn: -4 },
    ears: { at: [48, 7], width: 90 },
    chest: [47, 82],
    foot: 0.83,
  },
  bento: {
    width: 80,
    tall: 0.81,
    headroom: 0.9,
    eyes: { at: [44, 42], gap: 7, size: 5 },
    brow: { at: [40, 16], width: 56, turn: -5 },
    ears: { at: [46, -7], width: 104 },
    chest: [44, 76],
    foot: 0.93,
  },
  nino: {
    width: 68,
    tall: 1.1,
    headroom: 0.86,
    eyes: { at: [47, 34], gap: 6.2, size: 4.8 },
    brow: { at: [48.5, 20], width: 60, turn: -4 },
    ears: { at: [48, -3], width: 96 },
    chest: [47, 64],
    foot: 0.84,
  },
  tico: {
    width: 80,
    tall: 0.848,
    headroom: 0.95,
    eyes: { at: [48, 48], gap: 7.4, size: 5 },
    brow: { at: [48, 18], width: 52, turn: -3 },
    ears: { at: [48, -6], width: 104 },
    chest: [48, 81],
    foot: 0.9,
  },
  caco: {
    width: 70,
    tall: 1.064,
    headroom: 0.86,
    eyes: { at: [47, 35], gap: 5.7, size: 4.6 },
    brow: { at: [48.5, 20], width: 58, turn: -4 },
    ears: { at: [48.5, -3], width: 90 },
    chest: [47, 63],
    foot: 0.8,
  },
  amora: {
    width: 86,
    tall: 0.713,
    headroom: 0.93,
    eyes: { at: [39, 55], gap: 7.4, size: 5 },
    brow: { at: [42, 23], width: 40, turn: -3 },
    ears: { at: [42, 2], width: 88 },
    chest: [39, 83],
    // Low and wide, so the usual spot would be behind the tangled yarn.
    star: [39, 80],
    foot: 0.8,
  },
};

// The band is the part of the drawing that touches the forehead.
const bands = {
  beret: { width: 0.75, anchor: [0.46, 0.93] },
  beanie: { width: 1, anchor: [0.5, 0.94] },
  newsboy: { width: 0.79, anchor: [0.444, 0.95] },
  cap: { width: 0.92, anchor: [0.46, 0.95] },
} as const;

const toolWidths = {
  calendar: 27.5,
  book: 34,
  clapper: 29.7,
  pencil: 26.4,
  magnifier: 27.5,
  calculator: 23.1,
  megaphone: 31.9,
  laptop: 34,
} as const;

function scaleOf(look: CastLook, figure: Figure) {
  if (look.hat === "none") {
    return 1;
  }

  return look.hat === "headphones" ? 0.95 : figure.headroom;
}

type Place = (point: Point) => { x: number; y: number };

function hatPiece(look: CastLook, figure: Figure, width: number, place: Place): Piece | undefined {
  if (look.hat === "none") {
    return undefined;
  }

  if (look.hat === "headphones") {
    return {
      ...place(figure.ears.at),
      image: look.hat,
      dye: "accent",
      width: (width * figure.ears.width) / 100,
      anchor: [0.5, 0],
      turn: 0,
    };
  }

  const band = bands[look.hat];

  return {
    ...place(figure.brow.at),
    image: look.hat,
    dye: "accent",
    width: ((width * figure.brow.width) / 100) * (1.06 / band.width),
    anchor: band.anchor,
    turn: figure.brow.turn,
  };
}

function badgePiece({ detail }: CastLook, figure: Figure, scale: number, place: Place) {
  const centered = { anchor: [0.5, 0.5] as const };
  const [x, y] = figure.chest;
  if (detail === "star") {
    const at = place(figure.star ?? [x - 17, y]);

    return {
      ...at,
      ...centered,
      image: "badge",
      dye: "none",
      width: 15 * scale,
      turn: -10,
    } satisfies Piece;
  }

  if (detail === "bow") {
    return {
      ...place(figure.chest),
      ...centered,
      image: "bow",
      dye: "accent",
      width: 23 * scale,
      turn: 0,
    } satisfies Piece;
  }

  return undefined;
}

export function layoutOf(look: CastLook) {
  const figure = figures[look.body];
  const scale = scaleOf(look, figure);
  const width = figure.width * scale;
  const height = width * figure.tall;
  const center = look.tool === "none" ? CENTER : CENTER_WITH_TOOL;
  const left = center - width / 2;
  const place: Place = ([x, y]) => ({
    x: left + (width * x) / 100,
    y: GROUND - height + (height * y) / 100,
  });
  const glasses = look.detail === "glasses";
  const face = place(figure.eyes.at);
  // Lenses need room: the eyes move apart and shrink to stay inside the rims.
  const gap = scale * figure.eyes.gap * (glasses ? 1.16 : 1);
  const eye = scale * figure.eyes.size * (glasses ? 0.84 : 1.14);

  const body: Piece = {
    x: center,
    y: GROUND,
    image: look.body,
    dye: "fur",
    width,
    anchor: [0.5, 1],
    turn: 0,
  };
  const worn = [
    badgePiece(look, figure, scale, place),
    hatPiece(look, figure, width, place),
  ].filter((piece) => piece !== undefined);
  const rims: Piece | undefined = glasses
    ? { ...face, image: "glasses", dye: "accent", width: gap * 4.08, anchor: [0.5, 0.5], turn: 0 }
    : undefined;

  return {
    center,
    width,
    body,
    worn,
    rims,
    tool: toolPiece(look, center + width * (figure.foot - 0.5)),
    eyes: { ...face, gap, width: eye, height: eye * EYE_HEIGHT },
  };
}

function toolPiece({ tool }: CastLook, edge: number): Piece | undefined {
  if (tool === "none") {
    return undefined;
  }

  const width = toolWidths[tool];

  return {
    x: Math.min(100 - width / 2, edge + width * 0.17),
    y: 95.5,
    image: tool,
    dye: "felt",
    width,
    anchor: [0.5, 1],
    turn: 0,
  };
}
