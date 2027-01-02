import { z } from "zod";

import { CONFIRMATION_MINUTES, RESET_MINUTES } from "../credentials";
import type { Deliver, Message } from "./auth.server";

const receipt = z.object({ id: z.uuid() });

const letters = {
  reset: {
    subject: "Redefina sua senha do Nelcota Agents",
    title: "Redefina sua senha",
    text: `Use o botão abaixo para escolher uma nova senha. Este link vale por ${RESET_MINUTES} minutos e só pode ser usado uma vez.`,
    action: "Redefinir senha",
    footer: "Se você não pediu a troca, ignore este e-mail. Sua senha continuará a mesma.",
  },
  confirmation: {
    subject: "Confirme seu e-mail no Nelcota Agents",
    title: "Confirme seu e-mail",
    text: `Use o botão abaixo e digite a senha que você criou para liberar sua conta. Este link vale por ${CONFIRMATION_MINUTES} minutos.`,
    action: "Confirmar e-mail",
    footer: "Se você não criou esta conta, ignore este e-mail.",
  },
  existing: {
    subject: "Você já tem uma conta no Nelcota Agents",
    title: "Você já tem uma conta",
    text: "Alguém tentou criar uma conta com este e-mail, mas ela já existe. Se foi você, é só entrar. Se esqueceu a senha, peça uma nova na tela de login.",
    action: "Entrar na conta",
    footer: "Se não foi você, ignore este e-mail. Nada mudou na sua conta.",
  },
};

function content({ kind, url }: Message) {
  const { subject, title, text, action, footer } = letters[kind];
  const href = Bun.escapeHTML(url);

  return {
    subject,
    text: `${title}\n\n${text}\n\n${action}: ${url}\n\n${footer}`,
    html: `<!doctype html><html lang="pt-BR"><body style="font:16px/1.55 Arial,sans-serif;color:#292420">
      <div style="max-width:480px;margin:24px auto;padding:24px">
        <strong>Nelcota Agents</strong>
        <h1 style="font-size:26px">${title}</h1>
        <p>${text}</p>
        <p style="margin:28px 0"><a href="${href}" style="display:inline-block;padding:14px 24px;border-radius:10px;background:#241e1a;color:#ffe1c4;text-decoration:none">${action}</a></p>
        <p style="font-size:14px">Se o botão não funcionar, copie e cole este endereço no navegador<br><a style="word-break:break-all" href="${href}">${href}</a></p>
        <p style="font-size:14px;color:#605950">${footer}</p>
      </div></body></html>`,
  };
}

export function createDelivery(key: string, from: string): Deliver {
  return async (message) => {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      redirect: "error",
      body: JSON.stringify({
        from: `Nelcota Agents <${from}>`,
        to: [message.to],
        ...content(message),
      }),
    });

    if (!response.ok || !receipt.safeParse(await response.json()).success) {
      throw new Error("Email delivery failed");
    }
  };
}
