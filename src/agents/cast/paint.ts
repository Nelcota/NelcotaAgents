import { channel, loadImage, surface } from "../canvas";
import type { CastLook } from "./design";
import { layoutOf, type Piece } from "./layout";

export function castUrl(name: string) {
  return "/cast/" + name + ".webp";
}

const FELT_MIDTONE = 196;
const FUR_MIDTONE = 170;
const RED_START = 42;
const RED_RANGE = 45;
const CREAM_LUMINANCE = 0.82;
const MIN_EYE_CONTRAST = 2.5;

function parts(hex: string) {
  const color = Number.parseInt(hex.slice(1), 16);

  return [color >> 16, (color >> 8) & 255, color & 255] as const;
}

// Cream thread disappears on light fur, so those characters get graphite eyes.
export function darkEyes(fur: string) {
  const [red, green, blue] = parts(fur).map((part) => {
    const share = part / 255;

    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  const luminance = (red ?? 0) * 0.2126 + (green ?? 0) * 0.7152 + (blue ?? 0) * 0.0722;

  return (CREAM_LUMINANCE + 0.05) / (luminance + 0.05) < MIN_EYE_CONTRAST;
}

// Tools are drawn with red felt, and only that part takes the accent.
function redness(red: number, green: number) {
  return Math.min(1, Math.max(0, (red - green - RED_START) / RED_RANGE));
}

function colorize(ctx: CanvasRenderingContext2D, hex: string, felt: boolean) {
  const { width, height } = ctx.canvas;
  const pixels = ctx.getImageData(0, 0, width, height);
  const rgb = pixels.data;
  const curves = parts(hex).map((part) => channel(part, felt ? FELT_MIDTONE : FUR_MIDTONE));
  for (let i = 0; i < rgb.length; i += 4) {
    const red = rgb[i] ?? 0;
    const green = rgb[i + 1] ?? 0;
    const share = felt ? redness(red, green) : 1;
    const light = felt ? red : green;
    for (const [offset, curve] of curves.entries()) {
      const original = rgb[i + offset] ?? 0;
      rgb[i + offset] = original * (1 - share) + (curve[light] ?? 0) * share;
    }
  }

  ctx.putImageData(pixels, 0, 0);
}

type Shade = { blur: number; opacity: number };

function place(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  piece: Piece,
  shade?: Shade,
) {
  const unit = ctx.canvas.width / 100;
  const width = piece.width * unit;
  const height = (width * image.height) / image.width;
  ctx.save();
  ctx.translate(piece.x * unit, piece.y * unit);
  ctx.rotate((piece.turn * Math.PI) / 180);
  if (shade !== undefined) {
    ctx.shadowBlur = shade.blur * unit;
    ctx.shadowOffsetY = shade.blur * unit * 0.6;
    ctx.shadowColor = `rgb(20 10 6 / ${shade.opacity})`;
  }

  ctx.drawImage(image, -width * piece.anchor[0], -height * piece.anchor[1], width, height);
  ctx.restore();
}

async function paint(name: string, width: number, dye?: { color: string; felt: boolean }) {
  const image = await loadImage(castUrl(name));
  const painted = surface(width);
  painted.canvas.height = Math.max(1, Math.round((width * image.height) / image.width));
  painted.imageSmoothingQuality = "high";
  painted.drawImage(image, 0, 0, width, painted.canvas.height);
  if (dye !== undefined) {
    colorize(painted, dye.color, dye.felt);
  }

  return painted.canvas;
}

export function paintPicture(name: string, accent: string | undefined, width: number) {
  return paint(name, width, accent === undefined ? undefined : { color: accent, felt: true });
}

function draw(ctx: CanvasRenderingContext2D, look: CastLook, { image, dye, width }: Piece) {
  const pixels = Math.max(1, Math.ceil((ctx.canvas.width * width) / 100));
  if (dye === "none") {
    return paint(image, pixels);
  }

  return paint(image, pixels, {
    color: dye === "fur" ? look.fur : look.accent,
    felt: dye === "felt",
  });
}

function ground(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
  const unit = ctx.canvas.width / 100;
  const radius = (width * unit) / 2;
  ctx.save();
  ctx.translate(x * unit, y * unit);
  ctx.scale(1, 0.09);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  shadow.addColorStop(0, "rgb(0 0 0 / .55)");
  shadow.addColorStop(1, "rgb(0 0 0 / 0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

export type Layers = Record<"ground" | "body" | "rims" | "tool", HTMLCanvasElement>;

// Separate layers let the page move the body, eyes and tool on their own.
export async function paintLayers(look: CastLook, size: number): Promise<Layers> {
  const { center, width, body, worn, rims, tool } = layoutOf(look);
  const pieces = [body, ...worn, rims, tool].filter((piece) => piece !== undefined);
  const layers = {
    ground: surface(size),
    body: surface(size),
    rims: surface(size),
    tool: surface(size),
  };
  const painted = await Promise.all(
    pieces.map(async (piece) => ({ piece, image: await draw(layers.body, look, piece) })),
  );
  ground(layers.ground, center, 94, width * 0.9);
  if (tool !== undefined) {
    ground(layers.ground, tool.x, 95, tool.width * 1.05);
  }

  for (const { piece, image } of painted) {
    if (piece === body) {
      place(layers.body, image, piece);
      continue;
    }

    if (piece === tool) {
      place(layers.tool, image, piece, { blur: 1, opacity: 0.4 });
      continue;
    }

    const layer = piece === rims ? layers.rims : layers.body;
    place(layer, image, piece, { blur: 1.7, opacity: 0.45 });
  }

  return {
    ground: layers.ground.canvas,
    body: layers.body.canvas,
    rims: layers.rims.canvas,
    tool: layers.tool.canvas,
  };
}

export async function renderCast(look: CastLook, size: number) {
  const eye = castUrl(darkEyes(look.fur) ? "eye-pill-dark" : "eye-pill");
  const [layers, pill] = await Promise.all([paintLayers(look, size), loadImage(eye)]);
  const { eyes } = layoutOf(look);
  const unit = size / 100;
  const ctx = surface(size);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(layers.ground, 0, 0);
  ctx.drawImage(layers.body, 0, 0);
  for (const side of [-1, 1]) {
    ctx.drawImage(
      pill,
      (eyes.x + side * eyes.gap - eyes.width / 2) * unit,
      (eyes.y - eyes.height / 2) * unit,
      eyes.width * unit,
      eyes.height * unit,
    );
  }

  ctx.drawImage(layers.rims, 0, 0);
  ctx.drawImage(layers.tool, 0, 0);

  return ctx.canvas;
}
