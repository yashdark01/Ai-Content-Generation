import { GEMINI_MODELS } from "@/lib/models";
import { backendOrigin, forwardAuthHeaders } from "@/lib/proxy";

export async function GET(req: Request) {
  try {
    const res = await fetch(`${backendOrigin()}/api/models`, {
      headers: forwardAuthHeaders(req),
    });
    if (res.ok) {
      const text = await res.text();
      return new Response(text, {
        status: res.status,
        headers: {
          "Content-Type": res.headers.get("content-type") ?? "application/json",
        },
      });
    }
  } catch {
    /* use local fallback */
  }

  return Response.json(
    GEMINI_MODELS.map((m) => ({ id: m.id, label: m.label })),
    { status: 200 },
  );
}
