import { describe, expect, it } from "vitest";
import { safeEqual } from "./secrets";

describe("safeEqual", () => {
  it("is true only for identical strings", () => {
    expect(safeEqual("Bearer abc123", "Bearer abc123")).toBe(true);
    expect(safeEqual("Bearer abc123", "Bearer abc124")).toBe(false);
    expect(safeEqual("Bearer abc123", "bearer abc123")).toBe(false);
  });

  it("handles different lengths and empty strings without throwing", () => {
    expect(safeEqual("short", "a much longer string")).toBe(false);
    expect(safeEqual("", "x")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
  });

  it("handles non-ASCII text", () => {
    expect(safeEqual("päss-ключ", "päss-ключ")).toBe(true);
    expect(safeEqual("päss-ключ", "pass-ключ")).toBe(false);
  });
});
