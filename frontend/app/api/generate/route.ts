import { generateRequestSchema } from "@/lib/schemas";
import { backendOrigin, forwardAuthHeaders } from "@/lib/proxy";

const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  const parsed = generateRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { prompt, model, thread_id } = parsed.data;
  const auth = forwardAuthHeaders(req);
  const base = backendOrigin();
  const usePost =
    process.env.BACKEND_GENERATE_USE_POST === "true" || prompt.length > 1800;

  let upstream: Response;
  try {
    if (usePost) {
      upstream = await fetch(`${base}/api/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...auth,
        },
        body: JSON.stringify({ prompt, model, thread_id }),
      });
    } else {
      const u = new URL("/api/generate", base);
      u.searchParams.set("prompt", prompt);
      u.searchParams.set("model", model);
      u.searchParams.set("thread_id", thread_id);
      upstream = await fetch(u.toString(), { headers: auth });
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upstream unreachable";
    return Response.json(
      { error: "Backend unavailable", detail: message },
      { status: 502 },
    );
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => upstream.statusText);
    return new Response(text, { status: upstream.status });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: SSE_HEADERS,
  });
}
