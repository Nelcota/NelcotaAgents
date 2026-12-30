import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Edit } from "../../icons/actions";
import { HOURS, joinTime, MINUTES, parseTime, splitTime } from "./time";
import { Wheel } from "./wheel";

export const wrongTime = "Escreva assim: 18:30.";

type Props = { time: string; change: (time: string) => void; error: string | undefined };

function Wheels({ time, change }: Omit<Props, "error">) {
  const hours = useRef<{ focus: () => void }>(null);
  const minutes = useRef<{ focus: () => void }>(null);
  const latest = useRef(splitTime(time));

  useEffect(() => hours.current?.focus(), []);

  // Both wheels can still be moving, so each one keeps what the other has just chosen.
  function choose(part: Partial<{ hour: number; minute: number }>) {
    latest.current = { ...latest.current, ...part };
    change(joinTime(latest.current.hour, latest.current.minute));
  }

  const { hour, minute } = splitTime(time);

  return (
    <div className="time-drum">
      <Wheel
        ref={hours}
        label="Hora"
        unit={["hora", "horas"]}
        size={HOURS}
        page={3}
        value={hour}
        change={(value) => choose({ hour: value })}
        next={() => minutes.current?.focus()}
      />
      <b aria-hidden="true">:</b>
      <Wheel
        ref={minutes}
        label="Minuto"
        unit={["minuto", "minutos"]}
        size={MINUTES}
        page={10}
        value={minute}
        change={(value) => choose({ minute: value })}
      />
    </div>
  );
}

function TypedTime({ time, change, error }: Props) {
  return (
    <div className="time-typed">
      <label htmlFor="typed-time">Horário</label>
      <Input
        id="typed-time"
        // eslint-disable-next-line jsx_a11y/no-autofocus -- The person has just asked to type here.
        autoFocus
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        placeholder="18:30"
        defaultValue={time}
        aria-invalid={error !== undefined}
        aria-describedby="time-error"
        onFocus={(event) => event.target.select()}
        onChange={(event) => change(parseTime(event.target.value) ?? event.target.value)}
      />
    </div>
  );
}

function Picker({ time, change, error, close }: Props & { close: (keep: boolean) => void }) {
  const [typing, setTyping] = useState(false);
  const [refused, setRefused] = useState(false);
  const valid = parseTime(time) !== null;
  const message = refused && !valid ? wrongTime : error;

  function proceed(action: () => void) {
    setRefused(!valid);
    if (valid) {
      action();
    }
  }

  function press(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      close(false);
    }

    if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      proceed(() => close(true));
    }
  }

  return (
    // eslint-disable-next-line jsx_a11y/no-noninteractive-element-interactions -- It only listens for the Enter and Escape of the controls inside it.
    <fieldset aria-label="Horário de Brasília" className="time-picker" onKeyDown={press}>
      {typing ? (
        <TypedTime time={time} change={change} error={message} />
      ) : (
        <Wheels time={time} change={change} />
      )}
      <p id="time-error" className="editor-error" role="alert">
        {message}
      </p>
      <div className="time-actions">
        <Button
          type="button"
          className="text-link"
          onClick={() => proceed(() => setTyping(!typing))}
        >
          {typing ? "Usar a roda" : "Digitar horário"}
        </Button>
        <Button type="button" size="agent" onClick={() => proceed(() => close(true))}>
          Pronto
        </Button>
      </div>
    </fieldset>
  );
}

export function Clock({ time, change, error }: Props) {
  // The time to go back to when the person gives up. It is null while the clock is closed.
  const [before, setBefore] = useState<string | null>(null);
  const face = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const open = before !== null;

  useEffect(() => {
    if (!open && opened.current) {
      face.current?.focus();
    }

    opened.current = open;
  }, [open]);

  if (before !== null) {
    return (
      <Picker
        time={time}
        change={change}
        error={error}
        close={(keep) => {
          if (!keep) {
            change(before);
          }

          setBefore(null);
        }}
      />
    );
  }

  return (
    <Button
      ref={face}
      type="button"
      className="clock-face"
      aria-label={`Horário: ${time}. Mudar`}
      onClick={() => setBefore(time)}
    >
      {time}
      <Edit />
    </Button>
  );
}
