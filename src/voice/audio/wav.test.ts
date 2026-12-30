import { expect, test } from "bun:test";

import { encodeWav, secondsOf } from "./wav";

const bytesOf = async (file: Blob) => new Uint8Array(await file.arrayBuffer());

test("a recording becomes a 16 kHz mono WAV whose length can be read back", async () => {
  const file = await bytesOf(encodeWav(new Float32Array(8000).fill(0.5)));
  expect(new TextDecoder().decode(file.slice(0, 4))).toBe("RIFF");
  expect(new DataView(file.buffer).getUint32(24, true)).toBe(16000);
  expect(new DataView(file.buffer).getInt16(44, true)).toBe(16384);
  expect(secondsOf(file)).toBe(0.5);
});

test("sound past the limits is held at the limits instead of wrapping around", async () => {
  const view = new DataView((await bytesOf(encodeWav(new Float32Array([4, -4])))).buffer);
  expect([view.getInt16(44, true), view.getInt16(46, true)]).toEqual([32767, -32767]);
});

test("rejects empty, cut, forged and foreign files", async () => {
  const file = await bytesOf(encodeWav(new Float32Array(1600)));
  const forged = file.slice();
  new DataView(forged.buffer).setUint32(40, 2, true);
  const faster = file.slice();
  new DataView(faster.buffer).setUint32(24, 48000, true);
  const foreign = new TextEncoder().encode("<html>".repeat(40));
  for (const bad of [
    new Uint8Array(),
    file.slice(0, 44),
    file.slice(0, -1),
    forged,
    faster,
    foreign,
  ]) {
    expect(secondsOf(bad)).toBeUndefined();
  }
});
