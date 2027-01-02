import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";

import { AccessLink } from "../auth/links/access-link";

export const Route = createFileRoute("/redefinir-senha")({
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  component: ResetPage,
});

function ResetPage() {
  const hydrated = useHydrated();
  const hash = useLocation({ select: (location) => location.hash });

  return <AccessLink key={hash} purpose="reset" token={hydrated ? hash : null} />;
}
