import type { Transcript } from "./model";

type Options = {
  send: (samples: Float32Array) => Promise<Transcript>;
  fail: (error: string) => void;
};

// Answers are used in the order of the speech, one request at a time, until one fails.
export function createQueue({ send, fail }: Options) {
  let last = Promise.resolve();
  let waiting = 0;
  let broken = false;

  async function run(samples: Float32Array, receive: (text: string) => void) {
    if (broken) {
      return;
    }

    const reply = await send(samples);
    if (!reply.ok) {
      broken = true;
      fail(reply.error);

      return;
    }

    receive(reply.text);
  }

  return {
    add(samples: Float32Array, receive: (text: string) => void) {
      waiting += 1;
      last = last
        .then(() => run(samples, receive))
        .finally(() => {
          waiting -= 1;
        });
    },
    isFree: () => waiting === 0,
    isBroken: () => broken,
    settled: () => last,
  };
}
