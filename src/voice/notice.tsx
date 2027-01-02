import { type KeyboardEvent, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

const KEY = "nelcota_voice_notice";

export function knowsVoice() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    // Without storage the notice appears each time, which is better than never.
    return false;
  }
}

function remember() {
  try {
    localStorage.setItem(KEY, "seen");
  } catch (reason) {
    console.warn("The voice notice could not be remembered", reason);
  }
}

type VoiceNoticeProps = { accept: () => void; refuse: () => void };

export function VoiceNotice({ accept, refuse }: VoiceNoticeProps) {
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => first.current?.focus(), []);

  function leave(event: KeyboardEvent) {
    if (event.key === "Escape") {
      refuse();
    }
  }

  return (
    <fieldset className="voice-notice" aria-labelledby="voice-notice">
      <p id="voice-notice">
        Sua voz vai para a IA da Nelcota, que a transforma em texto. Nada é enviado ao agente antes
        de você conferir.
      </p>
      <Button
        ref={first}
        type="button"
        size="agent"
        variant="primary"
        onKeyDown={leave}
        onClick={() => {
          remember();
          accept();
        }}
      >
        Começar a gravar
      </Button>
      <Button type="button" size="agent" onKeyDown={leave} onClick={refuse}>
        Agora não
      </Button>
    </fieldset>
  );
}
