import "server-only";
import { RATE_LIMITS, type RateLimitPolicy } from "@/lib/rate-limits";
import { hashIp } from "@/server/auth/client-ip";
import { hitRateLimit } from "@/server/repositories/rate-limit-repository";

/**
 * Counts one use of an action by a visitor and says whether it is allowed.
 * The IP is hashed, so no raw address is stored. A database failure throws: callers must refuse
 * the request instead of letting it through unchecked.
 */
export async function checkRateLimit(policy: RateLimitPolicy, ip: string): Promise<{ allowed: boolean }> {
  const { limit, windowSeconds } = RATE_LIMITS[policy];
  const key = `${policy}:${hashIp(ip)}`;
  return { allowed: await hitRateLimit(key, limit, windowSeconds) };
}
