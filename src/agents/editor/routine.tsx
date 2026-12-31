import { useEffect, useState } from "react";

import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { previewRun, weekdays } from "../schedule";
import { Clock } from "./clock";
import type { Editing } from "./draft";
import { parseTime } from "./time";

// The server and the browser would disagree on the current minute, so it waits for the browser.
function useNow() {
  const [now, setNow] = useState<Date>();

  useEffect(() => {
    const refresh = () => setNow(new Date());
    refresh();
    const timer = window.setInterval(refresh, 30000);

    return () => window.clearInterval(timer);
  }, []);

  return now;
}

function Days({ editing: { draft, errors, change } }: { editing: Editing }) {
  return (
    <>
      <ToggleGroup
        type="multiple"
        className="routine-days"
        aria-label="Dias da semana"
        aria-describedby="days-error"
        value={draft.days.map(String)}
        onValueChange={(chosen) =>
          change({
            days: weekdays.map(({ day }) => day).filter((day) => chosen.includes(`${day}`)),
          })
        }
      >
        {weekdays.map(({ day, name, short }) => (
          <ToggleGroupItem key={day} type="button" value={`${day}`} aria-label={name}>
            {short}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p id="days-error" className="editor-error" role="alert">
        {errors.days}
      </p>
    </>
  );
}

export function Routine({ editing, paused }: { editing: Editing; paused: boolean }) {
  const { draft, errors, change, automate } = editing;
  const now = useNow();
  const time = parseTime(draft.time);
  const next = now === undefined || time === null ? null : previewRun(draft.days, time, now);

  return (
    <div className="editor-part">
      <div className="routine-switch">
        <label htmlFor="automatic">Executar automaticamente</label>
        <Switch id="automatic" checked={draft.automatic} onCheckedChange={automate} />
      </div>
      {draft.automatic ? (
        <>
          <Clock time={draft.time} change={(time) => change({ time })} error={errors.time} />
          <Days editing={editing} />
          <output className="editor-help">
            {next !== null &&
              (paused
                ? `A rotina está em pausa. Ao retomar, a próxima será ${next}.`
                : `Próxima execução: ${next}.`)}
          </output>
        </>
      ) : (
        <p className="editor-help">Ele só trabalha quando você pedir.</p>
      )}
    </div>
  );
}
