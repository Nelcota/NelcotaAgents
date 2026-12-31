import { SAMPLE_RATE } from "../model";
import worklet from "./capture.worklet.ts?worker&url";
import { encodeWav } from "./wav";

export async function openMicrophone(canceled: AbortSignal) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  let context: AudioContext | undefined;
  let closing: Promise<void> | undefined;

  async function release() {
    for (const track of stream.getTracks()) {
      track.stop();
    }

    await context?.close();
  }

  function close() {
    closing ??= release();

    return closing;
  }

  // The sound engine can take long to start, and whoever gives up must not wait for it.
  const abandon = () => {
    close().catch(reportError);
  };

  canceled.addEventListener("abort", abandon, { once: true });

  try {
    canceled.throwIfAborted();
    context = new AudioContext();
    await context.audioWorklet.addModule(worklet);
    await context.resume();
    const capture = new AudioWorkletNode(context, "capture", { numberOfOutputs: 0 });
    context.createMediaStreamSource(stream).connect(capture);

    return {
      rate: context.sampleRate,
      close,
      listen(hear: (samples: Float32Array) => void) {
        capture.port.addEventListener("message", ({ data: samples }: MessageEvent<unknown>) => {
          if (samples instanceof Float32Array) {
            hear(samples);
          }
        });
        // Messages wait in the port until this call, so the first sounds are not lost.
        capture.port.start();
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}

export type Microphone = Awaited<ReturnType<typeof openMicrophone>>;

export async function toWav(samples: Float32Array, rate: number) {
  const length = Math.floor((samples.length * SAMPLE_RATE) / rate);
  const offline = new OfflineAudioContext(1, length, SAMPLE_RATE);
  const buffer = offline.createBuffer(1, samples.length, rate);
  buffer.getChannelData(0).set(samples);
  const source = offline.createBufferSource();
  source.buffer = buffer;
  source.connect(offline.destination);
  source.start();

  return encodeWav((await offline.startRendering()).getChannelData(0));
}
