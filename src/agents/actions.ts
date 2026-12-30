import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";

import { auth, database } from "../auth/server/instance.server";
import { agentCommand, type Reply } from "./model";
import { changeSchedule, history, removeAgent, saveAgent } from "./repository.server";
import { execute } from "./runner.server";

export const manageAgent = createServerFn({ method: "POST" })
  .validator(agentCommand)
  .handler(async ({ data: command }): Promise<Reply> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const headers = getRequestHeaders();
    if (headers.get("origin") !== process.env.BETTER_AUTH_URL) {
      return { ok: false, error: "Origem inválida. Recarregue a página." };
    }

    const session = await auth.api.getSession({ headers });
    if (session === null || session.user.banned === true) {
      return { ok: false, error: "Entre novamente para gerenciar seus agentes." };
    }

    const owner = session.user.id;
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
      return { ok: false, error: "Não foi possível concluir a operação. Atualize a página." };
    }
  });
