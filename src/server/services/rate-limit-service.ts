import "server-only";
import { createHash } from "node:crypto";
import { RATE_LIMITS, type RateLimitPolicy } from "@/lib/rate-limits";
import { hitRateLimit } from "@/server/repositories/rate-limit-repository";

/**
 * Counts one use of an action by a visitor and says whether it is allowed.
 * The IP is hashed, so no raw address is stored. A database failure throws: callers must refuse
 * the request instead of letting it through unchecked.
 */
export async function checkRateLimit(policy: RateLimitPolicy, ip: string): Promise<{ allowed: boolean }> {
  const { limit, windowSeconds } = RATE_LIMITS[policy];
  const key = `${policy}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
  return { allowed: await hitRateLimit(key, limit, windowSeconds) };
}
