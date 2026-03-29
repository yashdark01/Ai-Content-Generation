import { generateRequestSchema } from "@/lib/schemas";
import { createServerClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { streamText } from "ai";

const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const raw = await req.json().catch(() => null);
    const parsed = generateRequestSchema.safeParse(raw);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { prompt, model } = parsed.data;

    // Stream text generation using AI SDK
    const result = await streamText({
      model,
      prompt,
      system: "You are a helpful assistant that generates detailed, well-structured reports and content. Provide comprehensive information that is accurate and useful.",
    });

    // Convert the AI SDK stream to SSE format
    const encoder = new TextEncoder();
    const customReadableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.fullStream) {
            if (
              chunk.type === "text-delta" &&
              "delta" in chunk &&
              chunk.delta
            ) {
              const sseData = {
                type: "text-delta",
                delta: chunk.delta,
              };
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(sseData)}\n\n`)
              );
            }
          }

          // Send completion event
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "done" })}\n\n`
            )
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "error", error: errorMessage })}\n\n`
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(customReadableStream, {
      headers: SSE_HEADERS,
    });
  } catch (error) {
    console.error("[API] Error in generate:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    return new Response(
      `data: ${JSON.stringify({
        type: "error",
        error: errorMessage,
      })}\n\n`,
      {
        headers: SSE_HEADERS,
        status: 500,
      }
    );
  }
}
