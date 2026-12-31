import { useEffect, useRef, useState } from "react";

import { explain, openSession, type Session, type Words } from "./session";

const silent: Words = { said: "", draft: "" };

type Phase = "off" | "opening" | "listening" | "finishing";
// Writing answers with a warning when the text did not fit.
type Options = { write: (text: string) => string; active: ((on: boolean) => void) | undefined };

function useProgress(active: Options["active"]) {
  const [phase, setPhase] = useState<Phase>("off");
  const [words, setWords] = useState(silent);
  const [error, setError] = useState("");
  const level = useRef(0);

  function begin() {
    setError("");
    setPhase("opening");
    active?.(true);
  }

  function reset() {
    level.current = 0;
    setPhase("off");
    setWords(silent);
    active?.(false);
  }

  return { phase, setPhase, words, setWords, error, setError, level, begin, reset };
}

// The recording can end by itself, long after the draft it started with has changed.
function useLatest<T>(value: T) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  return latest;
}

export function useVoice({ write, active }: Options) {
  const progress = useProgress(active);
  const { phase, setPhase, words, setWords, error, setError, level, begin, reset } = progress;
  const session = useRef<Session>(undefined);
  const latest = useLatest(write);

  useEffect(() => () => session.current?.cancel(), []);

  function end() {
    session.current?.cancel();
    session.current = undefined;
    reset();
  }

  function stop() {
    const current = session.current;
    if (current === undefined) {
      return;
    }

    setPhase("finishing");
    current
      .finish()
      .then((text) => {
        // Someone may have canceled while the last words were being transcribed.
        if (session.current === current) {
          end();
          setError(latest.current(text));
        }
      })
      .catch((reason: unknown) => fail(current, reason));
  }

  // A late failure of a canceled recording must not end the one that came after it.
  function fail(current: Session, reason: unknown) {
    if (session.current !== current) {
      return;
    }

    setError(explain(reason));
    end();
  }

  function start() {
    if (session.current !== undefined) {
      return;
    }

    const current = openSession({
      level: (value) => {
        level.current = value;
      },
      show: setWords,
      fail: setError,
      stop,
    });
    session.current = current;
    begin();
    current
      .open()
      .then(() => {
        if (session.current === current) {
          setPhase((now) => (now === "opening" ? "listening" : now));
        }
      })
      .catch((reason: unknown) => fail(current, reason));
  }

  return { phase, words, error, level, start, stop, cancel: end, dismiss: () => setError("") };
}

export type Voice = ReturnType<typeof useVoice>;
