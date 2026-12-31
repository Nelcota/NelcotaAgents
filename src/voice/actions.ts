import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { auth, database } from "../auth/server/instance.server";
import type { Transcript } from "./model";
import { hearVoice } from "./server/access.server";

export const transcribeVoice = createServerFn({ method: "POST" })
  .validator((body: FormData) => z.instanceof(FormData).parse(body))
  .handler(async ({ data: body }): Promise<Transcript> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const headers = getRequestHeaders();
    const currentUser = async () => (await auth.api.getSession({ headers }))?.user;
    try {
      return await hearVoice(database, { currentUser, headers, body });
    } catch {
      return { ok: false, error: "Não foi possível transcrever agora. Tente novamente." };
    }
  });
