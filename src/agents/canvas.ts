const images = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string) {
  const cached = images.get(url);
  if (cached !== undefined) {
    return cached;
  }

  const image = new Image();
  image.src = url;
  const ready = image
    .decode()
    .then(() => image)
    .catch((error: unknown) => {
      images.delete(url);
      throw error;
    });
  images.set(url, ready);

  return ready;
}

export function surface(size: number) {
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
export function channel(value: number, midpoint: number) {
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
