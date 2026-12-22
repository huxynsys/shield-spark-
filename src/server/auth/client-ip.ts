import "server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";

/**
 * The visitor's IP address from the headers the hosting platform sets (Vercel sets both).
 * Anything that is not a valid IP becomes "unknown", so unknown visitors share one strict bucket.
 * This trusts the platform to set these headers; behind a proxy that does not, it could be spoofed.
 */
export function clientIp(headers: Headers): string {
  const candidate = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  const ip = candidate.trim();
  return isIP(ip) ? ip : "unknown";
}

/** A short one-way hash of an IP, so limits and logs can tell visitors apart without storing the address. */
export const hashIp = (ip: string): string => createHash("sha256").update(ip).digest("hex").slice(0, 32);
