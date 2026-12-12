import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/** Compares two secrets in constant time. Hashing first makes the lengths equal, so length does not leak. */
export function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
