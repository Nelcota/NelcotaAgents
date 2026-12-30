import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { quotaDay } from "../../agents/quota.server";
import type { Database } from "../../database/client.server";
import { usage } from "../../database/schema/agents";
import { secondsOf, wavBytes } from "../audio/wav";
import { MAX_PIECE_SECONDS, MIN_SECONDS, type Transcript } from "../model";
import { transcribe } from "./transcribe.server";

const seconds = z.coerce.number().int().min(0).max(1000000);
const defaultConfig = {
  origin: process.env.BETTER_AUTH_URL,
  key: process.env.DEEPSEEK_API_KEY?.trim(),
  personal: seconds.catch(3600).parse(process.env.VOICE_DAILY_SECONDS),
  project: seconds.catch(18000).parse(process.env.VOICE_PROJECT_SECONDS),
  respond: transcribe,
};
type Config = typeof defaultConfig;
type Actor = { id: string; banned?: boolean | null | undefined };
type Call = {
  currentUser: () => Promise<Actor | undefined>;
  headers: Headers;
  body: FormData;
};

const refuse = (error: string) => ({ ok: false, error }) as const;

// The provider bills by the second, so the daily allowance counts seconds and not requests.
async function reserve(db: Database, owner: string, amount: number, config: Config) {
  const personal = `voice:${owner}`;
  const project = "voice-project";

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(4723825)`);
    const rows = await tx
      .select({ bucket: usage.bucket, count: usage.count })
      .from(usage)
      .where(and(eq(usage.day, quotaDay), inArray(usage.bucket, [personal, project])));
    const used = (bucket: string) => rows.find((row) => row.bucket === bucket)?.count ?? 0;
    if (used(personal) + amount > config.personal || used(project) + amount > config.project) {
      return false;
    }

    await tx
      .insert(usage)
      .values([personal, project].map((bucket) => ({ day: quotaDay, bucket, count: amount })))
      .onConflictDoUpdate({
        target: [usage.day, usage.bucket],
        set: { count: sql`${usage.count}+excluded.count` },
      });

    return true;
  });
}

async function readAudio(body: FormData) {
  const file = body.get("audio");
  if (!(file instanceof Blob) || file.size > wavBytes(MAX_PIECE_SECONDS)) {
    return undefined;
  }

  const length = secondsOf(new Uint8Array(await file.arrayBuffer()));
  if (length === undefined || length < MIN_SECONDS) {
    return undefined;
  }

  return { file, length };
}

export async function hearVoice(
  db: Database,
  { currentUser, headers, body }: Call,
  config = defaultConfig,
): Promise<Transcript> {
  if (headers.get("origin") !== config.origin) {
    return refuse("Origem inválida. Recarregue a página.");
  }

  const user = await currentUser();
  if (user === undefined || user.banned === true) {
    return refuse("Entre novamente para usar o microfone.");
  }

  if (config.key === undefined || config.key === "") {
    return refuse("A transcrição por voz ainda não está configurada.");
  }

  const audio = await readAudio(body);
  if (audio === undefined) {
    return refuse("Não foi possível ler a gravação. Tente novamente.");
  }

  if (!(await reserve(db, user.id, Math.ceil(audio.length), config))) {
    return refuse("Limite diário de voz atingido. Você ainda pode escrever.");
  }

  return config.respond(audio.file, config.key);
}
