declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, processor: typeof AudioWorkletProcessor): void;

const CHUNK = 2048;

class Capture extends AudioWorkletProcessor {
  private chunk = new Float32Array(CHUNK);
  private filled = 0;

  process([input]: Float32Array[][]) {
    const samples = input?.[0];
    if (samples === undefined) {
      return true;
    }

    this.chunk.set(samples, this.filled);
    this.filled += samples.length;
    if (this.filled >= CHUNK) {
      this.port.postMessage(this.chunk, [this.chunk.buffer]);
      this.chunk = new Float32Array(CHUNK);
      this.filled = 0;
    }

    return true;
  }
}

registerProcessor("capture", Capture);
