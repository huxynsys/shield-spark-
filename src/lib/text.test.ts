import { describe, expect, it } from "vitest";
import { truncate } from "./text";

describe("truncate", () => {
  it("leaves short text alone and collapses extra whitespace", () => {
    expect(truncate("  Intro   to\nCTF ", 50)).toBe("Intro to CTF");
  });

  it("cuts at a word boundary and adds an ellipsis, never exceeding the limit", () => {
    const result = truncate("Learn the basics of capture the flag competitions today", 30);
    expect(result).toBe("Learn the basics of capture…");
    expect(Array.from(result).length).toBeLessThanOrEqual(30);
  });

  it("hard-cuts text with no usable space", () => {
    const result = truncate("a".repeat(100), 20);
    expect(result).toBe(`${"a".repeat(19)}…`);
  });

  it("keeps emoji whole", () => {
    const result = truncate("😀".repeat(40), 10);
    expect(Array.from(result)).toHaveLength(10);
    expect(result.endsWith("…")).toBe(true);
    expect(result).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });

  it("handles text exactly at the limit and empty text", () => {
    expect(truncate("abcde", 5)).toBe("abcde");
    expect(truncate("", 5)).toBe("");
  });
});
