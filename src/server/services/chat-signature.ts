import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signs the assistant's own replies, so a visitor cannot send back made-up "assistant" turns as history.
 * The key is derived from the Gemini key (server only), so no extra secret is needed; rotating that key
 * only invalidates conversations in progress.
 */
const keyFrom = (secret: string) => createHmac("sha256", secret).update("shieldspark-chat-history-v1").digest();

export const signReply = (secret: string, text: string): string =>
  createHmac("sha256", keyFrom(secret)).update(text).digest("base64url");

export function isSignedReply(secret: string, text: string, signature: string): boolean {
  const expected = Buffer.from(signReply(secret, text));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
