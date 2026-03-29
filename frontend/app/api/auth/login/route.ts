import { loginRequestSchema } from "@/lib/schemas";
import { backendOrigin } from "@/lib/proxy";

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  const parsed = loginRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid credentials payload" },
      { status: 400 },
    );
  }
  try {
    const res = await fetch(`${backendOrigin()}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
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
