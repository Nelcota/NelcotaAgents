import {
  type KeyboardEvent,
  memo,
  type Ref,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";

import { COPIES, Drum } from "./drum";
import { two, typeDigit } from "./time";

const TYPING_MS = 900;

const Numbers = memo(function Numbers({ size }: { size: number }) {
  return Array.from({ length: size * COPIES }, (_, index) => (
    <span key={index} aria-hidden="true">
      {two(index % size)}
    </span>
  ));
});

type Props = {
  label: string;
  unit: readonly [one: string, many: string];
  size: number;
  page: number;
  value: number;
  change: (value: number) => void;
  // Called when the typed value is complete, to go on to the next wheel.
  next?: (() => void) | undefined;
  ref?: Ref<{ focus: () => void }>;
};

function useDrum({ size, value, change }: Pick<Props, "size" | "value" | "change">) {
  const wheel = useRef<HTMLDivElement>(null);
  const drum = useRef<Drum>(null);
  const latest = useRef({ value, change });

  useLayoutEffect(() => {
    latest.current = { value, change };
  });

  useLayoutEffect(() => {
    if (wheel.current === null) {
      return;
    }

    const created = new Drum(wheel.current, {
      size,
      read: () => latest.current.value,
      commit: (chosen) => {
        latest.current.value = chosen;
        latest.current.change(chosen);
      },
    });
    drum.current = created;

    return () => created.stop();
  }, [size]);

  return { wheel, drum };
}

function useTyping({ size, change, next }: Pick<Props, "size" | "change" | "next">) {
  const typed = useRef("");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function reset() {
    typed.current = "";
  }

  function type(digit: string, place: (value: number) => void) {
    const result = typeDigit(typed.current, digit, size);
    typed.current = result.typed;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(reset, TYPING_MS);
    change(result.value);
    place(result.value);
    if (result.complete) {
      next?.();
    }
  }

  return { type, reset };
}

export function Wheel({ label, unit, size, page, value, change, next, ref }: Props) {
  const { wheel, drum } = useDrum({ size, value, change });
  const { type, reset } = useTyping({ size, change, next });
  useImperativeHandle(ref, () => ({
    focus: () => wheel.current?.focus({ preventScroll: true }),
  }));

  function press(event: KeyboardEvent) {
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      type(event.key, (chosen) => drum.current?.place(chosen));

      return;
    }

    const moves = new Map([
      ["ArrowUp", 1],
      ["ArrowDown", -1],
      ["PageUp", page],
      ["PageDown", -page],
      ["Home", -value],
      ["End", size - 1 - value],
    ]);
    const by = moves.get(event.key);
    if (by !== undefined) {
      event.preventDefault();
      reset();
      drum.current?.step(by);
    }
  }

  return (
    <div
      ref={wheel}
      className="time-wheel"
      // eslint-disable-next-line jsx_a11y/prefer-tag-over-role -- A number input cannot show the turning column, and "Digitar horário" offers a real field.
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={size - 1}
      aria-valuenow={value}
      aria-valuetext={`${value} ${value === 1 ? unit[0] : unit[1]}`}
      onKeyDown={press}
      onFocus={reset}
      onPointerDown={reset}
      onWheel={reset}
    >
      <Numbers size={size} />
    </div>
  );
}
