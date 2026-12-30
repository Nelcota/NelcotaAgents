import { z } from "zod";

import { RESET_MINUTES } from "../credentials";
import type { DeliverReset } from "./auth.server";

const receipt = z.object({ id: z.uuid() });

function content(url: string) {
  const subject = "Redefina sua senha do Nelcota Agents";
  const note = `Este link vale por ${RESET_MINUTES} minutos e só pode ser usado uma vez.`;
  const footer = "Se você não pediu a troca, ignore este e-mail. Sua senha continuará a mesma.";
  const href = Bun.escapeHTML(url);

  return {
    subject,
    text: `${subject}\n\nEscolha sua nova senha em ${url}\n\n${note}\n\n${footer}`,
    html: `<!doctype html><html lang="pt-BR"><body style="font:16px/1.55 Arial,sans-serif;color:#292420">
      <div style="max-width:480px;margin:24px auto;padding:24px">
        <strong>Nelcota Agents</strong>
        <h1 style="font-size:26px">Redefina sua senha</h1>
        <p>Use o botão abaixo para escolher uma nova senha. ${note}</p>
        <p style="margin:28px 0"><a href="${href}" style="display:inline-block;padding:14px 24px;border-radius:10px;background:#241e1a;color:#ffe1c4;text-decoration:none">Redefinir senha</a></p>
        <p style="font-size:14px">Se o botão não funcionar, copie e cole este endereço no navegador<br><a style="word-break:break-all" href="${href}">${href}</a></p>
        <p style="font-size:14px;color:#605950">${footer}</p>
      </div></body></html>`,
  };
}

export function createDelivery(key: string, from: string): DeliverReset {
  return async ({ to, url }) => {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      redirect: "error",
      body: JSON.stringify({ from: `Nelcota Agents <${from}>`, to: [to], ...content(url) }),
    });

    if (!response.ok || !receipt.safeParse(await response.json()).success) {
      throw new Error("Reset email delivery failed");
    }
  };
}
