import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";

import { auth, database } from "../auth/server/instance.server";
import { readTalk, renewTalk } from "./conversation.server";
import { stopTalk } from "./live.server";
import {
  agentCommand,
  draft,
  type News,
  type Rehearsal,
  type Reply,
  type Speech,
  speech,
  talkCommand,
} from "./model";
import { changeSchedule, history, removeAgent, saveAgent } from "./repository.server";
import { beginTalk, execute, type Listener, rehearse, retryTalk } from "./runner.server";

const unfinished = "Não deu para concluir. Tente de novo.";

async function identify() {
  setResponseHeader("Cache-Control", "private, no-store");
  const headers = getRequestHeaders();
  if (headers.get("origin") !== process.env.BETTER_AUTH_URL) {
    return { ok: false, error: "Origem inválida. Recarregue a página." } as const;
  }

  const session = await auth.api.getSession({ headers });
  if (session === null || session.user.banned === true) {
    return { ok: false, error: "Entre novamente para gerenciar seus agentes." } as const;
  }

  return { ok: true, owner: session.user.id } as const;
}

export const testAgent = createServerFn({ method: "POST" })
  .validator(draft)
  .handler(async ({ data: tested }): Promise<Rehearsal> => {
    const person = await identify();
    if (!person.ok) {
      return person;
    }

    try {
      return await rehearse(database, person.owner, tested);
    } catch {
      return { ok: false, error: unfinished };
    }
  });

export const converse = createServerFn({ method: "POST" })
  .validator(talkCommand)
  .handler(async ({ data: command }): Promise<Reply> => {
    const person = await identify();
    if (!person.ok) {
      return person;
    }

    const { owner } = person;
    try {
      switch (command.action) {
        case "read":
          return await readTalk(database, owner, command.id);
        case "renew":
          return await renewTalk(database, owner, command.id);
        case "stop":
          return await stopTalk(database, { ...command, owner });
      }
    } catch {
      return { ok: false, error: unfinished };
    }
  });

async function respond(owner: string, command: Speech, listener: Listener): Promise<Reply> {
  try {
    switch (command.action) {
      case "say":
        return await execute(database, { ...command, owner, scheduled: false, listener });
      case "retry":
        return await retryTalk(database, { ...command, owner, listener });
      case "begin":
        return await beginTalk(database, owner, { ...command, listener });
    }
  } catch {
    return { ok: false, error: unfinished };
  }
}

// Whoever leaves stops listening, but the answer is still finished and saved.
function broadcast(work: (listener: Listener) => Promise<Reply>) {
  let listening = true;

  return new ReadableStream<News>({
    start(controller) {
      const tell = (news: News) => {
        if (listening) {
          controller.enqueue(news);
        }
      };

      work({
        begin: ({ id, runId, started }) =>
          tell({ kind: "started", id, runId, started: started.toISOString() }),
        write: (text) => tell({ kind: "text", text }),
      })
        .then((reply) => {
          tell({ kind: "finished", reply });
          if (listening) {
            controller.close();
          }
        })
        .catch((error: unknown) => {
          if (listening) {
            controller.error(error);
          }
        });
    },
    cancel() {
      listening = false;
    },
  });
}

export const speak = createServerFn({ method: "POST" })
  .validator(speech)
  .handler(async ({ data: command }) => {
    const person = await identify();

    return broadcast(async (listener) =>
      person.ok ? respond(person.owner, command, listener) : person,
    );
  });

export const manageAgent = createServerFn({ method: "POST" })
  .validator(agentCommand)
  .handler(async ({ data: command }): Promise<Reply> => {
    const person = await identify();
    if (!person.ok) {
      return person;
    }

    const { owner } = person;
    try {
      switch (command.action) {
        case "save":
          return await saveAgent(database, owner, command);
        case "pause":
          return await changeSchedule(database, owner, command.id, command.paused);
        case "remove":
          return await removeAgent(database, owner, command.id);
        case "history":
          return await history(database, owner, command.id);
        case "run":
          return await execute(database, {
            owner,
            id: command.id,
            message: command.message,
            scheduled: false,
          });
      }
    } catch {
      return { ok: false, error: unfinished };
    }
  });
