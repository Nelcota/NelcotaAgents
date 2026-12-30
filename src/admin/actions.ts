import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";

import { auth, database } from "../auth/server/instance.server";
import { applyUserAction } from "./directory.server";
import { userAction } from "./model";

export const manageUser = createServerFn({ method: "POST" })
  .validator(userAction)
  .handler(async ({ data: command }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const headers = getRequestHeaders();
    if (headers.get("origin") !== process.env.BETTER_AUTH_URL) {
      return { ok: false, signedOut: false };
    }

    return applyUserAction(auth, headers, command, database);
  });
