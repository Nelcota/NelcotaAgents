import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";

import { Access } from "../auth/access";

export const Route = createFileRoute("/redefinir-senha")({
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  component: ResetPage,
});

function ResetPage() {
  const hydrated = useHydrated();
  const hash = useLocation({ select: (location) => location.hash });

  return <Access email={null} token={hydrated ? hash : ""} />;
}
