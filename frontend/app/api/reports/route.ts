import { backendOrigin, forwardAuthHeaders } from "@/lib/proxy";

export async function GET(req: Request) {
  try {
    const res = await fetch(`${backendOrigin()}/api/reports`, {
      headers: forwardAuthHeaders(req),
    });
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "application/json",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upstream unreachable";
    return Response.json(
      { error: "Backend unavailable", detail: message },
      { status: 502 },
    );
  }
}
