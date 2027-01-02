import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";

import { ResetLink } from "../auth/links/reset-link";

export const Route = createFileRoute("/redefinir-senha")({
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  component: ResetPage,
});

function ResetPage() {
  const hydrated = useHydrated();
  const hash = useLocation({ select: (location) => location.hash });

  return <ResetLink key={hash} token={hydrated ? hash : null} />;
}
