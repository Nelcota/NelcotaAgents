import { emptyPiece, follow, hasSpeech, isComplete, isIdle, loudness } from "./audio/piece";
import { join, type Transcript } from "./model";
import { createQueue } from "./queue";

const DRAFT_SECONDS = 1.5;
const LEAD_SECONDS = 0.3;

type Options = {
  rate: number;
  send: (samples: Float32Array) => Promise<Transcript>;
  show: (words: { said: string; draft: string }) => void;
  fail: (error: string) => void;
};

function merge(chunks: Float32Array[]) {
  const samples = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    samples.set(chunk, offset);
    offset += chunk.length;
  }

  return samples;
}

// The provider has no live mode: a finished piece is sent once, and the current one is
// sent again while it grows.
export function createDictation({ rate, send, show, fail }: Options) {
  const queue = createQueue({ send, fail });
  let chunks: Float32Array[] = [];
  let piece = emptyPiece;
  let turn = 0;
  let sentAt = 0;
  let words = { said: "", draft: "" };

  function settle() {
    const samples = merge(chunks);
    chunks = [];
    piece = emptyPiece;
    sentAt = 0;
    turn += 1;
    queue.add(samples, (text) => {
      words = { said: join(words.said, text), draft: "" };
      show(words);
    });
  }

  function preview() {
    const mine = turn;
    sentAt = piece.seconds;
    queue.add(merge(chunks), (text) => {
      words = { ...words, draft: text };
      // The piece may have ended while this answer was on its way: its final text comes next.
      if (mine === turn) {
        show(words);
      }
    });
  }

  function hear(samples: Float32Array) {
    if (queue.isBroken()) {
      return;
    }

    const seconds = samples.length / rate;
    chunks.push(samples);
    piece = follow(piece, loudness(samples), seconds);
    if (isComplete(piece, seconds)) {
      settle();

      return;
    }

    if (isIdle(piece)) {
      chunks = chunks.slice(-Math.ceil(LEAD_SECONDS / seconds));
      piece = { ...emptyPiece, seconds: chunks.length * seconds };

      return;
    }

    if (queue.isFree() && hasSpeech(piece) && piece.seconds - sentAt >= DRAFT_SECONDS) {
      preview();
    }
  }

  async function finish() {
    if (hasSpeech(piece)) {
      settle();
    }

    await queue.settled();

    return join(words.said, words.draft);
  }

  return { hear, finish };
}
