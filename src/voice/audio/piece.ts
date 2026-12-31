import { MAX_PIECE_SECONDS } from "../model";

const SPEECH_LEVEL = 0.012;
const MIN_SPEECH_SECONDS = 0.2;
const PAUSE_SECONDS = 0.7;
const LEAD_SECONDS = 0.4;

// A piece is the stretch of speech between two pauses. Each one is transcribed on its own.
export type Piece = { seconds: number; spoken: number; quiet: number };
export const emptyPiece: Piece = { seconds: 0, spoken: 0, quiet: 0 };

export function loudness(samples: Float32Array) {
  if (samples.length === 0) {
    return 0;
  }

  return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
}

export function follow(piece: Piece, level: number, seconds: number): Piece {
  const voiced = level >= SPEECH_LEVEL;

  return {
    seconds: piece.seconds + seconds,
    spoken: piece.spoken + (voiced ? seconds : 0),
    quiet: voiced ? 0 : piece.quiet + seconds,
  };
}

export function hasSpeech(piece: Piece) {
  return piece.spoken >= MIN_SPEECH_SECONDS;
}

export function isComplete(piece: Piece, next: number) {
  return (
    hasSpeech(piece) && (piece.quiet >= PAUSE_SECONDS || piece.seconds + next > MAX_PIECE_SECONDS)
  );
}

// Silence before the first word is dropped, except for a moment that keeps its first sound.
export function isIdle(piece: Piece) {
  return !hasSpeech(piece) && piece.quiet > LEAD_SECONDS;
}
