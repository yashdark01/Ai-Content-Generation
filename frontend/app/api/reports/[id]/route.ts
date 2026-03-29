import { backendOrigin, forwardAuthHeaders } from "@/lib/proxy";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });
  try {
    const res = await fetch(
      `${backendOrigin()}/api/reports/${encodeURIComponent(id)}`,
      {
        headers: forwardAuthHeaders(req),
      },
    );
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

export async function DELETE(req: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });
  try {
    const res = await fetch(
      `${backendOrigin()}/api/reports/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: forwardAuthHeaders(req),
      },
    );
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
