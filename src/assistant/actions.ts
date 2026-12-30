import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";

import { auth } from "../auth/server/instance.server";
import { ask } from "./chat.server";
import { chatInput } from "./model";

export const sendMessage = createServerFn({ method: "POST" })
  .validator(chatInput)
  .handler(({ data: input }) => {
    setResponseHeader("Cache-Control", "private, no-store");

    const headers = getRequestHeaders();
    const currentUser = async () => (await auth.api.getSession({ headers }))?.user;

    return ask(currentUser, headers, input);
  });
