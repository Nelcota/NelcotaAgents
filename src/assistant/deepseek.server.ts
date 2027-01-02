import { z } from "zod";

import type { ChatInput, ChatResult } from "./model";

const completion = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().trim().min(1) }),
        finish_reason: z.enum(["stop", "length"]),
      }),
    )
    .min(1),
});
// People only know the AI by the name of the product.
const unavailable = "A IA da Nelcota não conseguiu responder. Tente de novo.";
export const timeoutMessage = "A IA da Nelcota demorou para responder. Tente de novo.";
export const errors = new Map([
  [401, "A IA da Nelcota está sem acesso. Avise o administrador."],
  [402, "O saldo da IA da Nelcota acabou. Avise o administrador."],
  [429, "A IA da Nelcota está muito ocupada. Aguarde um pouco."],
]);

type Send = (request: Request) => Promise<Response>;

export async function complete(
  input: ChatInput,
  key: string,
  send: Send = fetch,
  persona = "Você é o assistente do Nelcota Agents.",
): Promise<ChatResult> {
  const signal = AbortSignal.timeout(60000);
  const messages = input.history.flatMap(({ question, answer }) => [
    { role: "user", content: question },
    { role: "assistant", content: answer },
  ]);
  try {
    const response = await send(
      new Request("https://api.deepseek.com/chat/completions", {
        method: "POST",
        redirect: "error",
        signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: "deepseek-flash",
          thinking: { type: "disabled" },
          stream: false,
          max_tokens: 2048,
          messages: [
            {
              role: "system",
              content: `${persona}\nVocê faz parte da IA da Nelcota. Responda em português do Brasil, em texto simples. Você não tem acesso a dados ou ações do painel.`,
            },
            ...messages,
            { role: "user", content: input.question },
          ],
        }),
      }),
    );
    if (!response.ok) {
      return { ok: false, error: errors.get(response.status) ?? unavailable };
    }

    const parsed = completion.safeParse(await response.json());
    const choice = parsed.data?.choices[0];
    if (choice === undefined) {
      return { ok: false, error: unavailable };
    }

    return {
      ok: true,
      answer: choice.message.content,
      truncated: choice.finish_reason === "length",
    };
  } catch {
    return {
      ok: false,
      error: signal.aborted ? timeoutMessage : unavailable,
    };
  }
}
