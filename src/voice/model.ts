export const SAMPLE_RATE = 16000;
export const MIN_SECONDS = 0.1;
export const MAX_PIECE_SECONDS = 20;
export const MAX_RECORDING_SECONDS = 120;
export const MAX_TRANSCRIPT = 4000;

export type Transcript = { ok: true; text: string } | { ok: false; error: string };

export function join(...parts: string[]) {
  return parts
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .join(" ");
}

export function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
