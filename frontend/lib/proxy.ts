import { getBackendUrl } from "@/lib/env";

export function forwardAuthHeaders(req: Request): HeadersInit {
  const auth = req.headers.get("authorization");
  return auth ? { Authorization: auth } : {};
}

export function backendOrigin(): string {
  return getBackendUrl().replace(/\/$/, "");
}
