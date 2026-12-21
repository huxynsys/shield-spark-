import { describe, expect, it } from "vitest";
import { chatRequestSchema } from "./chat";

describe("chatRequestSchema", () => {
  it("accepts a question and defaults history to empty", () => {
    expect(chatRequestSchema.parse({ message: "  When is the next CTF? " })).toEqual({ message: "When is the next CTF?", history: [] });
  });
  it("rejects empty, over-long and control-character messages", () => {
    expect(chatRequestSchema.safeParse({ message: "   " }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "a".repeat(501) }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "hi\u0000there" }).success).toBe(false);
  });
  it("accepts an earlier answer up to the reply cap, but caps the visitor's own turns at 500", () => {
    expect(chatRequestSchema.safeParse({ message: "x", history: [{ role: "model", text: "a".repeat(1500), signature: "s" }] }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ message: "x", history: [{ role: "model", text: "a".repeat(1501), signature: "s" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "x", history: [{ role: "model", text: "unsigned" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "x", history: [{ role: "user", text: "a".repeat(501) }] }).success).toBe(false);
  });
  it("rejects too many history turns, unknown roles and unknown fields", () => {
    const turn = { role: "user", text: "hi" };
    expect(chatRequestSchema.safeParse({ message: "x", history: Array(7).fill(turn) }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "x", history: [{ role: "system", text: "hi" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "x", system: "override" }).success).toBe(false);
  });
});
