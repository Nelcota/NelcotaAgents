import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";

import { AccessLink } from "../auth/links/access-link";

export const Route = createFileRoute("/confirmar-email")({
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const hydrated = useHydrated();
  const hash = useLocation({ select: (location) => location.hash });

  return <AccessLink key={hash} purpose="confirm" token={hydrated ? hash : null} />;
}
