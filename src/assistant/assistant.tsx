import { useHydrated } from "@tanstack/react-router";
import { useState } from "react";

import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Message, MessageContent, MessageHeader } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";

import { presets } from "../agents/presets";
import { Refresh } from "../icons/actions";
import { Idea, ReviewText } from "../icons/work";
import type { PanelData } from "../panel/model";
import { Composer, Introduction } from "../panel/stage";
import { sendMessage } from "./actions";
import { MAX_ANSWER, MAX_HISTORY, MAX_PROMPT, type Turn } from "./model";

type Exchange = Turn & { truncated: boolean };
const starters = [
  {
    icon: <Idea />,
    label: "Organizar ideias",
    description: "Transforme anotações soltas em um plano de ação.",
    text: "Organize as ideias abaixo em um plano de ação.\n\n",
  },
  {
    icon: <ReviewText />,
    label: "Revisar um texto",
    description: "Ajuste o tom e deixe o texto mais claro.",
    text: "Revise o texto abaixo para deixá-lo mais claro e direto.\n\n",
  },
];

function Messages({ turns, pending }: { turns: Exchange[]; pending: string }) {
  return (
    <MessageScrollerProvider defaultScrollPosition="last-anchor">
      <MessageScroller>
        <MessageScrollerViewport className="chat-log" aria-label="Conversa">
          <MessageScrollerContent role="log" aria-label="Mensagens">
            {turns.map(({ question, answer, truncated }, index) => (
              <MessageScrollerItem scrollAnchor key={index}>
                <Question text={question} />
                <Message>
                  <MessageHeader>
                    <h2>DeepSeek</h2>
                  </MessageHeader>
                  <MessageContent>
                    <p dir="auto">{answer}</p>
                    {truncated && <small>A resposta atingiu o limite. Peça para continuar.</small>}
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
            {pending !== "" && (
              <MessageScrollerItem scrollAnchor>
                <Question text={pending} />
                <p className="chat-wait">Preparando resposta…</p>
              </MessageScrollerItem>
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton className="icon-action chat-end" />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

function Question({ text }: { text: string }) {
  return (
    <Message align="end">
      <Bubble align="end">
        <BubbleContent asChild>
          <p className="chat-question" dir="auto">
            {text}
          </p>
        </BubbleContent>
      </Bubble>
    </Message>
  );
}

function useChat() {
  const [turns, setTurns] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const hydrated = useHydrated();
  const waiting = pending !== "";
  const ready = hydrated && !waiting && draft.trim() !== "";

  async function submit() {
    if (!ready) {
      return;
    }

    const question = draft.trim();
    const history = turns.slice(-MAX_HISTORY).map(({ question: previous, answer }) => ({
      question: previous,
      answer: answer.slice(0, MAX_ANSWER),
    }));
    setError("");
    setPending(question);
    setDraft("");
    try {
      const result = await sendMessage({ data: { history, question } });
      if (!result.ok) {
        setError(result.error);
        setDraft(question);

        return;
      }

      setTurns([...turns, { question, answer: result.answer, truncated: result.truncated }]);
    } catch {
      setError("Não foi possível enviar a mensagem. Verifique sua conexão e tente novamente.");
      setDraft(question);
    } finally {
      setPending("");
    }
  }

  function reset() {
    setTurns([]);
    setDraft("");
    setError("");
  }

  return {
    fail: () => setError("Não foi possível enviar a mensagem."),
    draft,
    setDraft,
    turns,
    waiting,
    pending,
    ready,
    submit,
    error,
    reset,
  };
}

export function Assistant({ account }: { account: PanelData }) {
  const chat = useChat();
  if (!account.isAdmin) {
    return null;
  }

  const start = chat.turns.length === 0 && !chat.waiting;

  return (
    <div className="stage">
      {start ? (
        <Introduction
          look={presets[2].appearance}
          title="Tudo pronto."
          subtitle="Como posso ajudar?"
        >
          Faça uma pergunta, compartilhe uma ideia ou cole um texto para revisar.
        </Introduction>
      ) : (
        <Messages turns={chat.turns} pending={chat.pending} />
      )}
      <Composer
        draft={chat.draft}
        change={chat.setDraft}
        locked={chat.waiting}
        disabled={!chat.ready}
        action="Enviar mensagem"
        label="Mensagem para a DeepSeek"
        limit={MAX_PROMPT}
        submit={() => {
          chat.submit().catch(() => chat.fail());
        }}
        error={chat.error}
        suggestions={start ? starters : undefined}
        note={
          <>
            As mensagens vão para a DeepSeek. O painel descarta a conversa ao sair desta tela.
            {chat.turns.length > 0 && (
              <span>
                {chat.turns.length === 1 ? "1 resposta" : `${chat.turns.length} respostas`}
              </span>
            )}
            {(!start || chat.draft !== "") && (
              <Button type="button" disabled={chat.waiting} onClick={chat.reset}>
                <Refresh /> Recomeçar
              </Button>
            )}
          </>
        }
      />
    </div>
  );
}
