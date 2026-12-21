import { describe, expect, it } from "vitest";
import { isSignedReply, signReply } from "./chat-signature";

const SECRET = "gemini-key-value-0123456789";

describe("chat reply signatures", () => {
  it("accepts a reply with its own signature", () => {
    expect(isSignedReply(SECRET, "Hello", signReply(SECRET, "Hello"))).toBe(true);
  });
  it("rejects edited text, another reply's signature, a different key and junk", () => {
    const sig = signReply(SECRET, "Hello");
    expect(isSignedReply(SECRET, "Hello!", sig)).toBe(false);
    expect(isSignedReply(SECRET, "Bye", sig)).toBe(false);
    expect(isSignedReply("another-key-value-0123456789", "Hello", sig)).toBe(false);
    expect(isSignedReply(SECRET, "Hello", "x")).toBe(false);
  });
});
