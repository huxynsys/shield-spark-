import "server-only";
import { z } from "zod";
import { parseTurnstileEnv } from "@/lib/env";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5000;

/** Tokens are at most 2048 characters (Cloudflare docs). */
const tokenSchema = z.string().min(1).max(2048);
const answerSchema = z.object({ success: z.boolean(), "error-codes": z.array(z.string()).optional() });

/** Codes that mean the visitor's token is bad (not our setup). Cloudflare's documented list. */
const TOKEN_PROBLEMS = new Set(["missing-input-response", "invalid-input-response", "timeout-or-duplicate"]);
const KNOWN_CODES = new Set([...TOKEN_PROBLEMS, "missing-input-secret", "invalid-input-secret", "bad-request", "internal-error"]);

/** passed: a real person. failed: bad, expired or reused token. unavailable: we could not ask Cloudflare. */
export type TurnstileResult = "passed" | "failed" | "unavailable";

/**
 * Checks a Turnstile token with Cloudflare. The widget alone protects nothing; this call does.
 * Fails closed: anything unexpected is "unavailable", never "passed". Logs never include the token or secret.
 */
export async function verifyTurnstile(token: unknown, ip: string): Promise<TurnstileResult> {
  const parsedToken = tokenSchema.safeParse(token);
  if (!parsedToken.success) return "failed";

  let secret: string;
  try {
    secret = parseTurnstileEnv(process.env).TURNSTILE_SECRET_KEY;
  } catch {
    console.error("turnstile: TURNSTILE_SECRET_KEY is not configured.");
    return "unavailable";
  }

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: parsedToken.data, ...(ip !== "unknown" ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    // Cloudflare can answer 400 with a JSON body that says why, so read it whatever the status is.
    const answer = answerSchema.safeParse(await response.json().catch(() => null));
    if (!answer.success) {
      console.error(`turnstile: unexpected answer from the verification service (status ${response.status}).`);
      return "unavailable";
    }
    const codes = answer.data["error-codes"] ?? [];
    if (!answer.data.success && codes.length > 0 && codes.every((code) => TOKEN_PROBLEMS.has(code))) return "failed";
    if (!response.ok || (!answer.data.success && codes.some((code) => !TOKEN_PROBLEMS.has(code)))) {
      // Only documented codes are logged: they describe our setup (for example a wrong secret) and hold nothing private.
      console.error(`turnstile: the verification service refused the request (${codes.filter((c) => KNOWN_CODES.has(c)).join(", ") || `status ${response.status}`}).`);
      return "unavailable";
    }
    return answer.data.success ? "passed" : "failed";
  } catch {
    console.error("turnstile: could not reach the verification service.");
    return "unavailable";
  }
}
