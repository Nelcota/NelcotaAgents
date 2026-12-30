import { createFileRoute } from "@tanstack/react-router";
import { getRequestIP } from "@tanstack/react-start/server";

import { clientIpHeader, isAuthRequest } from "../../../auth/server/endpoints.server";
import { auth } from "../../../auth/server/instance.server";

function authenticate({ request }: { request: Request }) {
  if (!isAuthRequest(request.method, new URL(request.url).pathname)) {
    return new Response(null, { status: 404 });
  }

  const headers = new Headers(request.headers);
  headers.set(clientIpHeader, getRequestIP() ?? "127.0.0.1");

  return auth.handler(new Request(request, { headers }));
}

export const Route = createFileRoute("/api/auth/$")({
  server: { handlers: { GET: authenticate, POST: authenticate } },
});
