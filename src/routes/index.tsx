import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader } from "@tanstack/react-start/server";

import { Access } from "../auth/access";
import { auth } from "../auth/server/instance.server";
import { AccessPreview } from "../dev/access-preview";

const isSignedIn = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const session = await auth.api.getSession({ headers: getRequestHeaders() });

  return session !== null && session.user.banned !== true;
});

export const Route = createFileRoute("/")({
  loader: async () => {
    if (await isSignedIn()) {
      redirect({ to: "/painel", replace: true, throw: true });
    }
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: Home,
});

function Home() {
  if (import.meta.env.DEV) {
    return <AccessPreview email={null} />;
  }

  return <Access email={null} />;
}
