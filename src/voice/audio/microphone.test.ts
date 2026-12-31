import { afterEach, beforeEach, expect, mock, test } from "bun:test";

await mock.module("./capture.worklet.ts?worker&url", () => ({ default: "capture.js" }));
const { openMicrophone } = await import("./microphone");

const real = { AudioContext: globalThis.AudioContext, mediaDevices: navigator.mediaDevices };
const stopTrack = mock();
const closeContext = mock(() => Promise.resolve());
const addModule = mock(() => new Promise<void>(() => undefined));

class SlowContext {
  audioWorklet = { addModule };
  close = closeContext;
}

function provide(AudioContext: unknown, mediaDevices: unknown) {
  Object.defineProperty(globalThis, "AudioContext", { value: AudioContext, configurable: true });
  Object.defineProperty(navigator, "mediaDevices", { value: mediaDevices, configurable: true });
}

beforeEach(() => {
  mock.clearAllMocks();
  const stream = { getTracks: () => [{ stop: stopTrack }] };
  provide(SlowContext, { getUserMedia: () => Promise.resolve(stream) });
});

afterEach(() => provide(real.AudioContext, real.mediaDevices));

test("canceling while the sound engine still starts turns the microphone off", async () => {
  const control = new AbortController();
  const opening = openMicrophone(control.signal);
  await Bun.sleep(0);
  expect(addModule).toHaveBeenCalledTimes(1);
  expect(stopTrack).not.toHaveBeenCalled();

  control.abort();
  expect(stopTrack).toHaveBeenCalledTimes(1);
  expect(closeContext).toHaveBeenCalledTimes(1);
  expect(Bun.peek.status(opening)).toBe("pending");
});

test("a permission given after canceling never starts the recording", async () => {
  const canceled = AbortSignal.abort();
  await expect(openMicrophone(canceled)).rejects.toBe(canceled.reason);
  expect(stopTrack).toHaveBeenCalledTimes(1);
  expect(addModule).not.toHaveBeenCalled();
});
