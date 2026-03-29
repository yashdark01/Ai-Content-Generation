import { sseFrameSchema, type SseFrame } from "@/lib/schemas";

/** Parse a single SSE line (`data: {...}`). */
export function parseSseLine(line: string): SseFrame | null {
  const trimmed = line.replace(/\r$/, "").trimEnd();
  if (!trimmed.startsWith("data:")) return null;
  const payload = trimmed.slice(5).replace(/^\s/, "");
  if (payload === "[DONE]") return { done: true };
  try {
    const raw: unknown = JSON.parse(payload);
    const parsed = sseFrameSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Read a fetch Response body as newline-delimited SSE and invoke onFrame for each JSON payload.
 */
export async function consumeSseFromResponse(
  response: Response,
  onFrame: (frame: SseFrame) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!response.body) {
    throw new Error("No response body");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (!signal?.aborted) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      const frame = parseSseLine(line);
      if (frame) onFrame(frame);
    }
  }
}
