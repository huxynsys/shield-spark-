import "server-only";
import { z } from "zod";
import { parseTurnstileEnv } from "@/lib/env";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5000;

/** Tokens are at most 2048 characters (Cloudflare docs). */
const tokenSchema = z.string().min(1).max(2048);
const answerSchema = z.object({ success: z.boolean() });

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
    if (!response.ok) {
      console.error(`turnstile: the verification service answered ${response.status}.`);
      return "unavailable";
    }
    const answer = answerSchema.safeParse(await response.json());
    if (!answer.success) {
      console.error("turnstile: unexpected answer from the verification service.");
      return "unavailable";
    }
    return answer.data.success ? "passed" : "failed";
  } catch {
    console.error("turnstile: could not reach the verification service.");
    return "unavailable";
  }
}
