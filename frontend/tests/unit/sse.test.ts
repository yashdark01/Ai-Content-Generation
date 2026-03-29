import { describe, it, expect } from "vitest";
import { parseSseLine } from "@/lib/sse";

describe("parseSseLine", () => {
  it("parses JSON token frame", () => {
    expect(parseSseLine('data: {"token":"hello","done":false}')).toEqual({
      token: "hello",
      done: false,
    });
  });

  it("parses done frame", () => {
    expect(parseSseLine('data: {"done":true}')).toEqual({ done: true });
  });

  it("returns null for non-data lines", () => {
    expect(parseSseLine(": keep-alive")).toBeNull();
  });
});
