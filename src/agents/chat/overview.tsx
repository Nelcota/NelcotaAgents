import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { Composer } from "../../panel/stage";
import { MAX_TASK, type Profile } from "../model";
import { AgentPortrait } from "../portrait";
import { type Preset, presets } from "../presets";
import { chatWith } from "./functions";
import { post } from "./outbox";
import { HelperTool } from "./tools";

type Props = { firstName: string; agents: readonly Profile[] };

export function TalkOverview({ firstName, agents }: Props) {
  const [draft, setDraft] = useState("");
  const [helper, setHelper] = useState<Preset>(presets[0]);
  const navigate = useNavigate();

  function open(preset: Preset, draftTask?: string) {
    navigate({
      to: "/painel",
      search: chatWith(preset, agents),
      state: draftTask === undefined ? {} : { draftTask },
    }).catch(() => window.location.assign("/painel?aba=agentes"));
  }

  function send() {
    post(helper.name, draft.trim());
    open(helper);
  }

  return (
    <div className="talk">
      <div className="talk-body">
        <h2 className="talk-greeting">
          Olá, {firstName}. <span>O que vamos fazer hoje?</span>
        </h2>
        <div className="talk-jobs">
          {presets.map((preset) => (
            <section key={preset.name} aria-label={preset.role}>
              <AgentPortrait look={preset.appearance} large />
              <div>
                <h3>{preset.role}</h3>
                <ul>
                  {preset.functions.map(({ label, text }) => (
                    <li key={label}>
                      <Button type="button" onClick={() => open(preset, text)}>
                        {label}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      </div>
      <Composer
        start
        draft={draft}
        change={setDraft}
        limit={MAX_TASK}
        label="O que você precisa"
        placeholder="Escreva o que você precisa"
        action="Enviar"
        disabled={draft.trim() === ""}
        tools={<HelperTool helper={helper} choose={setHelper} />}
        submit={send}
      />
    </div>
  );
}
