import { useSyncExternalStore } from "react";

function desktop() {
  return window.matchMedia("(min-width: 48rem)");
}

function subscribe(update: () => void) {
  const query = desktop();
  query.addEventListener("change", update);

  return () => query.removeEventListener("change", update);
}

export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => !desktop().matches,
    () => false,
  );
}
