import { type Accessory, colorOf, type Flower } from "./design";

type Layer = "base" | Accessory;
const images = new Map<Layer, Promise<HTMLImageElement>>();

export function imageUrl(piece: Layer) {
  return "/flower/" + piece + ".webp";
}

function load(piece: Layer) {
  const cached = images.get(piece);
  if (cached !== undefined) {
    return cached;
  }

  const image = new Image();
  image.src = imageUrl(piece);
  const ready = image
    .decode()
    .then(() => image)
    .catch((error: unknown) => {
      images.delete(piece);
      throw error;
    });
  images.set(piece, ready);

  return ready;
}

function surface(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("Canvas unavailable");
  }

  return context;
}

// The midpoint is the measured shade of each undyed fabric. Keep highlights
// and shadows even when the selected color is pure black or white.
function channel(value: number, midpoint: number) {
  const tone = 12 + value * 0.94;

  return Uint8ClampedArray.from({ length: 256 }, (_, gray) => {
    const ratio = gray / midpoint;
    if (ratio <= 1) {
      return tone * ratio ** (midpoint < 80 ? 0.75 : 1);
    }

    const gloss = (gray - midpoint) / (255 - midpoint);

    return tone + (255 - tone) * gloss ** 1.85 + 22 * (ratio - 1);
  });
}

function tint(image: HTMLImageElement, color: string, piece: Layer, width: number) {
  const mid = midtones[piece];
  const ctx = surface(width);
  const height = Math.round((width * image.height) / image.width);
  ctx.canvas.height = height;
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const rgb = pixels.data;
  const base = Number.parseInt(color.slice(1), 16);
  const red = channel(base >> 16, mid);
  const green = channel((base >> 8) & 255, mid);
  const blue = channel(base & 255, mid);
  for (let i = 0; i < rgb.length; i += 4) {
    if ((rgb[i + 3] ?? 0) < 9) {
      rgb[i + 3] = 0;
      continue;
    }

    const greenLight = rgb[i + 1] ?? 0;
    const light = piece === "bow" ? Math.round(((rgb[i] ?? 0) * 2 + greenLight) / 3) : greenLight;
    rgb[i] = red[light] ?? 0;
    rgb[i + 1] = green[light] ?? 0;
    rgb[i + 2] = blue[light] ?? 0;
  }

  ctx.putImageData(pixels, 0, 0);

  return ctx;
}

function petals(image: HTMLImageElement, color: string, width: number) {
  const ctx = tint(image, color, "base", width);
  // Restore the bead eyes from the original 1254 px master after dyeing.
  ctx.scale(width / 1254, width / 1254);
  ctx.beginPath();
  ctx.ellipse(551, 564, 40, 57, 0, 0, 2 * Math.PI);
  ctx.moveTo(755, 562);
  ctx.ellipse(715, 562, 40, 57, 0, 0, 2 * Math.PI);
  ctx.clip();
  ctx.drawImage(image, 0, 0, 1254, 1254);

  return ctx.canvas;
}

// Positions use a 1024 px square and the center of each layer as its anchor.
const fit = {
  bare: [512, 505, 1024, 1024, 0],
  base: [512, 559, 932, 932, -10],
  newsboy: [429, 246, 740, 352, -19],
  beret: [433, 265, 783, 300, -20],
  cap: [456, 232, 804, 373, -14],
  crown: [430, 191, 486, 280, -15],
  beanie: [448, 222, 754, 370, -15],
  bucket: [460, 241, 812, 318, -14],
  tophat: [428, 201, 536, 370, -14],
  headphones: [512, 407, 964, 572, 0],
  earmuffs: [512, 379, 987, 693, 0],
  round: [509, 512, 280, 143, -10],
  shades: [508, 512, 383, 162, -10],
  hearts: [509, 509, 291, 177, -10],
  bow: [516, 756, 302, 201, -9],
  star: [728, 719, 174, 174, 12],
  heart: [720, 714, 182, 182, 12],
} as const;
type Placement = readonly [number, number, number, number, number];

function place(ctx: CanvasRenderingContext2D, item: CanvasImageSource, box: Placement, shade = 0) {
  const [x, y, w, h, degrees] = box;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.shadowBlur = (shade * ctx.canvas.width) / 1024;
  ctx.shadowOffsetY = ctx.shadowBlur * 0.55;
  if (shade > 0) {
    ctx.shadowColor = "rgba(20, 10, 6, .55)";
  }

  ctx.drawImage(item, -w / 2, -h / 2, w, h);
  ctx.restore();
}

const midtones = {
  base: 175,
  newsboy: 55,
  beret: 50,
  cap: 116,
  beanie: 112,
  bucket: 118,
  crown: 123,
  tophat: 113,
  bow: 134,
  star: 192,
  heart: 125,
  round: 92,
  hearts: 128,
  shades: 141,
  headphones: 119,
  earmuffs: 135,
};

// The original lenses and reflections stay neutral under every frame color.
function lenses(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  ctx.scale(ctx.canvas.width / 2060, ctx.canvas.height / 763);
  const lens = new Path2D(
    "M207 327 C204 164 376 151 568 164 C768 165 850 213 823 375 C791 559 747 636 539 632 C295 629 229 581 207 327Z",
  );
  ctx.save();
  ctx.clip(lens);
  ctx.drawImage(image, 0, 0, 2060, 763);
  ctx.restore();
  const mirrored = new Path2D();
  mirrored.addPath(lens, new DOMMatrix([-1, 0, 0, 1, 2056, 0]));
  ctx.clip(mirrored);
  ctx.drawImage(image, 0, 0, 2060, 763);
}

function detailPosition(piece: Exclude<Flower["extra"], "none">, look: Flower): Placement {
  const [x, y, w, h] = fit[piece];
  const bare = look.hat === "none";
  if (piece !== "bow" && (look.audio ?? "none") !== "none") {
    return [671, bare ? 725 : 803, w, h, 10];
  }

  return bare ? [x, y - 40, w, h, 0] : fit[piece];
}

function audioPosition(piece: "headphones" | "earmuffs", hat: Flower["hat"]): Placement {
  const [x, y, w, h] = fit[piece];
  if (hat === "none") {
    return piece === "headphones" ? [512, 366, 994, 558, 0] : [512, 351, 987, 693, 0];
  }

  if (hat === "beret") {
    return [x, y + 45, w, h - 66, 0];
  }

  if (hat === "crown" || hat === "tophat") {
    const inset = piece === "headphones" ? 48 : 96;

    return [x, y + inset / 2, w, h - inset, 0];
  }

  return fit[piece];
}

function position(piece: Accessory, look: Flower): Placement {
  if (piece === "headphones" || piece === "earmuffs") {
    return audioPosition(piece, look.hat);
  }

  if (piece === look.eyewear && look.hat === "none") {
    const [, y, w, h] = fit[piece];

    return [517, y - 60, w * 1.1, h * 1.1, 0];
  }

  return piece === look.extra ? detailPosition(piece, look) : fit[piece];
}

// Follow the inside of each headband down to the pads. The lower outline
// stays open so that the petals below the headphones keep their shape.
const headbands = {
  headphones:
    "M-100 680 L136 590 L136 410 C210 185 350 90 500 90 S790 185 864 410 L864 590 L1100 680 V2000 H-100Z",
  earmuffs:
    "M-100 710 L205 570 L210 450 C270 245 370 150 500 150 S730 245 790 450 L795 570 L1100 710 V2000 H-100Z",
};

function drawBody(ctx: CanvasRenderingContext2D, body: HTMLCanvasElement, look: Flower) {
  ctx.save();
  const audio = look.audio;
  if (audio === "headphones" || audio === "earmuffs") {
    const [x, y, w, h] = audioPosition(audio, look.hat);
    const mask = new Path2D();
    mask.addPath(
      new Path2D(headbands[audio]),
      new DOMMatrix([w / 1000, 0, 0, h / 1000, x - w / 2, y - h / 2]),
    );
    ctx.clip(mask);
  }

  place(ctx, body, look.hat === "none" ? fit.bare : fit.base);
  ctx.restore();
}

function drawPiece(
  ctx: CanvasRenderingContext2D,
  look: Flower,
  piece: Accessory,
  image: HTMLImageElement,
) {
  const box = position(piece, look);
  const color = colorOf(look, piece);
  if ((piece === "bow" && color === "#d6374c") || (piece === "star" && color === "#ecac33")) {
    place(ctx, image, box, 14);

    return;
  }

  const width = Math.ceil((ctx.canvas.width * box[2]) / 1024);
  const painted = tint(image, color, piece, width);
  if (piece === "shades") {
    lenses(painted, image);
  }

  const shadow = piece === look.eyewear ? 8 : 14;
  place(ctx, painted.canvas, box, piece === look.hat ? 25 : shadow);
}

export async function renderFlower(look: Flower, size: number) {
  const pieces = [look.audio, look.hat, look.eyewear, look.extra].filter(
    (piece): piece is Accessory => piece !== undefined && piece !== "none",
  );
  const [body, layers] = await Promise.all([
    load("base"),
    Promise.all(pieces.map(async (piece) => ({ piece, image: await load(piece) }))),
  ]);
  const ctx = surface(size);
  ctx.scale(size / 1024, size / 1024);
  ctx.imageSmoothingQuality = "high";
  drawBody(ctx, petals(body, look.fur, size), look);

  for (const { piece, image } of layers) {
    drawPiece(ctx, look, piece, image);
  }

  return ctx.canvas;
}
