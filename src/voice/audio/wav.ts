import { SAMPLE_RATE } from "../model";

const HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;

// The provider accepts only 16-bit PCM WAV or Ogg Opus, and browsers record neither.
function headerOf(audioBytes: number) {
  const header = new DataView(new ArrayBuffer(HEADER_BYTES));
  const label = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      header.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  label(0, "RIFF");
  header.setUint32(4, HEADER_BYTES - 8 + audioBytes, true);
  label(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, SAMPLE_RATE, true);
  header.setUint32(28, SAMPLE_RATE * BYTES_PER_SAMPLE, true);
  header.setUint16(32, BYTES_PER_SAMPLE, true);
  header.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  label(36, "data");
  header.setUint32(40, audioBytes, true);

  return new Uint8Array(header.buffer);
}

export function encodeWav(samples: Float32Array) {
  const audio = new DataView(new ArrayBuffer(samples.length * BYTES_PER_SAMPLE));
  for (const [index, sample] of samples.entries()) {
    const level = Math.min(1, Math.max(-1, sample));
    audio.setInt16(index * BYTES_PER_SAMPLE, Math.round(level * 32767), true);
  }

  return new Blob([headerOf(audio.byteLength), audio.buffer], { type: "audio/wav" });
}

export function wavBytes(seconds: number) {
  return HEADER_BYTES + Math.ceil(seconds * SAMPLE_RATE) * BYTES_PER_SAMPLE;
}

// Only the exact format written above is accepted, so the length cannot be forged.
export function secondsOf(file: Uint8Array) {
  const audioBytes = file.length - HEADER_BYTES;
  if (audioBytes <= 0 || audioBytes % BYTES_PER_SAMPLE !== 0) {
    return undefined;
  }

  const expected = headerOf(audioBytes);
  if (expected.some((byte, index) => byte !== file[index])) {
    return undefined;
  }

  return audioBytes / BYTES_PER_SAMPLE / SAMPLE_RATE;
}
