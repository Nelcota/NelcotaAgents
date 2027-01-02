import type { complete } from "../assistant/deepseek.server";
import { user } from "../database/schema/auth";
import { createTestDatabase } from "../database/test-database";

type Heard = Parameters<typeof complete>;

export function createConfig(fields: { personal?: number } = {}) {
  const heard: { input: Heard[0]; persona: Heard[3] }[] = [];
  const respond: typeof complete = (input, _key, _send, persona) => {
    heard.push({ input, persona });

    return Promise.resolve({ ok: true, answer: `Answer ${heard.length}`, truncated: false });
  };

  return { heard, config: { key: "test-only", personal: 20, project: 50, respond, ...fields } };
}

export async function fixture() {
  const context = await createTestDatabase();
  await context.database
    .insert(user)
    .values(["first", "second"].map((id) => ({ id, email: id + "@example.org", name: id })));

  return context;
}

export const hello = {
  model: "Lume",
  message: "Sell coffee",
  messageId: crypto.randomUUID(),
} as const;
