import { createFileRoute, useHydrated, useLocation } from "@tanstack/react-router";

import { ConfirmationLink } from "../auth/links/confirmation-link";

export const Route = createFileRoute("/confirmar-email")({
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const hydrated = useHydrated();
  const hash = useLocation({ select: (location) => location.hash });

  return <ConfirmationLink key={hash} token={hydrated ? hash : null} />;
}
