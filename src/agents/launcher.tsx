import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { ChatBubble, Refresh, Search } from "../glyphs";
import { panelTarget } from "../panel/model";
import { Composer, Introduction } from "../panel/stage";
import { Editor } from "./editor";
import type { Definition } from "./model";
import { type Preset, presets } from "./presets";

type Props = { preset: Preset; firstName?: never } | { firstName: string; preset?: never };

function starterCards(preset?: Preset) {
  return preset?.name === "VSL"
    ? [
        {
          icon: <ChatBubble />,
          label: "Contar o que eu vendo",
          description: "Uma frase já basta para começar.",
          text: "Escreva um roteiro para vender ",
        },
        {
          icon: <Search />,
          label: "Revisar um roteiro pronto",
          description: "Encontre o que atrapalha a venda e reescreva os trechos.",
          text: "Revise este roteiro de vendas e sugira melhorias.\n\n",
        },
      ]
    : [
        {
          icon: <ChatBubble />,
          label: preset !== undefined ? "Usar a tarefa sugerida" : "Planejar meu dia",
          description:
            preset !== undefined
              ? "Veja o exemplo e adapte o pedido."
              : "Organize as prioridades em blocos de tempo.",
          text: preset?.task ?? presets[0].task,
        },
        {
          icon: <Search />,
          label: preset !== undefined ? "Personalizar a tarefa" : "Revisar um texto",
          description:
            preset !== undefined
              ? "Comece pelo objetivo e pelo resultado que espera."
              : "Deixe o texto mais claro e direto.",
          text:
            preset !== undefined
              ? "Objetivo: \nResultado esperado: "
              : "Revise o texto abaixo e sugira uma versão mais clara.\n\n",
        },
      ];
}

function greeting({ firstName, preset }: Props) {
  if (firstName !== undefined) {
    return {
      title: `Olá, ${firstName}.`,
      subtitle: "O que vamos criar hoje?",
      description:
        "Descreva uma tarefa para o seu novo agente ou escolha uma das sugestões abaixo.",
    };
  }

  if (preset.name === "VSL") {
    return {
      title: "Opa, já é a minha cena?",
      subtitle: "Então bora montar o filme.",
      description:
        "Me conte o que você vende e para quem. Vou usar esses detalhes para montar o roteiro.",
    };
  }

  return {
    title: `Oi, eu sou ${preset.name}.`,
    subtitle: "Vamos começar?",
    description: preset.description,
  };
}

function draftAgent(task: string, preset?: Preset): Definition {
  return {
    name: preset?.name ?? "",
    appearance: preset?.appearance ?? presets[2].appearance,
    instructions: preset?.instructions ?? "",
    task: task.trim() !== "" ? task.trim() : (preset?.task ?? ""),
    rhythm: "manual",
    time: "09:00",
  };
}

export function Launcher(props: Props) {
  const { preset } = props;
  const [draft, setDraft] = useState("");
  const { title, subtitle, description } = greeting(props);
  const initial = draftAgent(draft, preset);

  return (
    <div className="stage">
      <Introduction
        look={initial.appearance}
        video={preset?.name === "VSL"}
        mood={draft.trim() === "" ? "idle" : "listening"}
        title={title}
        subtitle={subtitle}
      >
        {description}
      </Introduction>
      <Composer
        draft={draft}
        change={setDraft}
        limit={2400}
        label="Tarefa do novo agente"
        action="Configurar agente"
        suggestions={starterCards(preset)}
        note={
          <>
            Você pode ajustar a tarefa no editor antes de criar o agente.{" "}
            <Link {...panelTarget("agentes")}>Ver meus agentes</Link>
            {preset !== undefined && draft !== "" && (
              <Button type="button" onClick={() => setDraft("")}>
                <Refresh /> Recomeçar
              </Button>
            )}
          </>
        }
        wrap={(button) => <Editor initial={initial}>{button}</Editor>}
      />
    </div>
  );
}
