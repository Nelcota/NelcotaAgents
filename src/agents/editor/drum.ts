import { turn } from "./time";

export const COPIES = 5;
const MIDDLE = 2;
const ROWS = 5;
const REST_MS = 140;
const GLIDE_MS = 200;
const DRAG_START_PX = 4;
// A mouse wheel notch moves a lot at once, while a touchpad sends many small steps.
const NOTCH_PX = 80;
const BEND_DEGREES = 20;
const VISIBLE = 3;

type Options = { size: number; read: () => number; commit: (value: number) => void };
type Drag = { from: number; top: number; moved: boolean };

// Touch and touchpads scroll natively. A mouse also drags, clicks and turns one by one.
export class Drum {
  readonly #wheel: HTMLElement;
  readonly #options: Options;
  readonly #height: number;
  readonly #events = new AbortController();
  #frame = 0;
  #rest = 0;
  #gliding = false;
  #touching = false;
  #drag: Drag | null = null;

  constructor(wheel: HTMLElement, options: Options) {
    this.#wheel = wheel;
    this.#options = options;
    this.#height = wheel.clientHeight / ROWS;
    this.#listen();
    this.place(options.read());
  }

  // Always in the middle copy of the numbers, so the wheel never reaches an end.
  place(value: number) {
    this.#halt();
    this.#wheel.scrollTop = (MIDDLE * this.#options.size + value) * this.#height;
    this.#bend();
  }

  step(by: number) {
    const value = turn(this.#options.read(), by, this.#options.size);
    this.#options.commit(value);
    this.place(value);
  }

  stop() {
    this.#events.abort();
    this.#halt();
    window.clearTimeout(this.#rest);
  }

  #listen() {
    const wheel = this.#wheel;
    const { signal } = this.#events;
    const release = (event: PointerEvent) => this.#release(event);
    const letGo = () => {
      this.#touching = false;
      this.#waitRest();
    };

    wheel.addEventListener("scroll", () => this.#follow(), { signal });
    wheel.addEventListener("wheel", (event) => this.#roll(event), { signal, passive: false });
    wheel.addEventListener("pointerdown", (event) => this.#press(event), { signal });
    wheel.addEventListener("pointermove", (event) => this.#pull(event), { signal });
    wheel.addEventListener("pointerup", release, { signal });
    wheel.addEventListener("pointercancel", release, { signal });
    wheel.addEventListener("click", (event) => this.#tap(event), { signal });
    wheel.addEventListener("touchend", letGo, { signal });
    wheel.addEventListener("touchcancel", letGo, { signal });
    // A finger holding the wheel still has not finished choosing.
    wheel.addEventListener(
      "touchstart",
      () => {
        this.#halt();
        this.#touching = true;
      },
      { signal, passive: true },
    );
  }

  #halt() {
    cancelAnimationFrame(this.#frame);
    this.#gliding = false;
  }

  // Only the numbers near the middle bend. The others have no style, so they cost nothing.
  #bend() {
    const position = this.#wheel.scrollTop / this.#height;
    const middle = Math.round(position);
    for (const item of this.#wheel.querySelectorAll<HTMLElement>("[data-near]")) {
      item.removeAttribute("data-near");
      item.removeAttribute("style");
    }

    for (let index = middle - VISIBLE; index <= middle + VISIBLE; index += 1) {
      const item = this.#wheel.children[index];
      if (item instanceof HTMLElement) {
        const distance = index - position;
        const depth = Math.min(Math.abs(distance), VISIBLE);
        item.dataset["near"] = String(Math.round(depth));
        item.style.transform = `rotateX(${-distance * BEND_DEGREES}deg) scale(${1 - depth * 0.14})`;
      }
    }
  }

  // The value is known at once, so confirming in the middle of the movement is safe.
  #glide(row: number) {
    const value = turn(row, 0, this.#options.size);
    this.#options.commit(value);
    this.#halt();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.place(value);

      return;
    }

    const from = this.#wheel.scrollTop;
    const distance = row * this.#height - from;
    const start = performance.now();
    const move = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / GLIDE_MS));
      if (progress === 1) {
        this.place(value);

        return;
      }

      this.#wheel.scrollTop = from + distance * (1 - (1 - progress) ** 3);
      this.#bend();
      this.#frame = requestAnimationFrame(move);
    };

    this.#gliding = true;
    this.#frame = requestAnimationFrame(move);
  }

  #row() {
    return Math.round(this.#wheel.scrollTop / this.#height);
  }

  #rowsFromMiddle(clientY: number) {
    const box = this.#wheel.getBoundingClientRect();

    return Math.round((clientY - box.top - box.height / 2) / this.#height);
  }

  #follow() {
    if (this.#gliding) {
      return;
    }

    this.#bend();
    const value = turn(this.#row(), 0, this.#options.size);
    if (value !== this.#options.read()) {
      this.#options.commit(value);
    }

    this.#waitRest();
  }

  #waitRest() {
    window.clearTimeout(this.#rest);
    this.#rest = window.setTimeout(() => this.#settle(), REST_MS);
  }

  #settle() {
    if (this.#drag !== null || this.#gliding || this.#touching) {
      return;
    }

    const row = this.#row();
    if (Math.abs(this.#wheel.scrollTop - row * this.#height) > 1) {
      this.#glide(row);

      return;
    }

    this.place(turn(row, 0, this.#options.size));
  }

  #roll(event: WheelEvent) {
    // With Ctrl the person is zooming the page.
    if (event.ctrlKey) {
      return;
    }

    if (Math.abs(event.deltaY) < NOTCH_PX) {
      this.#halt();

      return;
    }

    event.preventDefault();
    this.step(Math.sign(event.deltaY));
  }

  #press(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    this.#halt();
    this.#drag = { from: event.clientY, top: this.#wheel.scrollTop, moved: false };
    this.#wheel.setPointerCapture(event.pointerId);
  }

  #pull(event: PointerEvent) {
    if (this.#drag === null) {
      return;
    }

    const distance = this.#drag.from - event.clientY;
    this.#drag.moved ||= Math.abs(distance) > DRAG_START_PX;
    if (this.#drag.moved) {
      this.#wheel.scrollTop = this.#drag.top + distance;
    }
  }

  #release(event: PointerEvent) {
    if (this.#drag === null) {
      return;
    }

    const { moved } = this.#drag;
    this.#drag = null;
    this.#glide(this.#row() + (moved ? 0 : this.#rowsFromMiddle(event.clientY)));
  }

  // A mouse was already handled when the button went up.
  #tap(event: MouseEvent) {
    const mouse = event instanceof PointerEvent && event.pointerType === "mouse";
    const rows = this.#rowsFromMiddle(event.clientY);
    if (!mouse && event.detail > 0 && rows !== 0) {
      this.#glide(this.#row() + rows);
    }
  }
}
