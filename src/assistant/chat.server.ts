import { complete } from "./deepseek.server";
import type { ChatInput, ChatResult } from "./model";

const requests = new Map<string, number[]>();

function reserve(id: string) {
  const now = Date.now();
  const since = now - 60000;
  for (const [user, timestamps] of requests) {
    if ((timestamps.at(-1) ?? 0) <= since) {
      requests.delete(user);
    }
  }

  const recent = (requests.get(id) ?? []).filter((time) => time > since);
  if (recent.length >= 10) {
    return false;
  }

  requests.set(id, [...recent, now]);

  return true;
}

type Actor = { id: string; role?: string | null | undefined; banned?: boolean | null | undefined };

export async function ask(
  currentUser: () => Promise<Actor | undefined>,
  headers: Headers,
  input: ChatInput,
  config = {
    origin: process.env.BETTER_AUTH_URL,
    key: process.env.DEEPSEEK_API_KEY,
    respond: complete,
  },
): Promise<ChatResult> {
  const forbidden = {
    ok: false,
    error: "Entre com uma conta de administrador para usar o assistente.",
  } as const;
  if (headers.get("origin") !== config.origin) {
    return forbidden;
  }

  const user = await currentUser();
  if (user?.role !== "admin" || user.banned === true) {
    return forbidden;
  }

  const key = config.key?.trim();
  if (key === undefined || key === "") {
    return {
      ok: false,
      error: "Configure a chave da IA da Nelcota no servidor para usar o assistente.",
    };
  }

  if (!reserve(user.id)) {
    return {
      ok: false,
      error: "Limite de 10 mensagens por minuto. Aguarde um pouco antes de enviar.",
    };
  }

  return config.respond(input, key);
}
