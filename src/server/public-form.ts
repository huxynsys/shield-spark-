import "server-only";
import type { RateLimitPolicy } from "@/lib/rate-limits";
import { clientIp } from "@/server/auth/client-ip";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, readJsonBody } from "@/server/http";
import { checkRateLimit } from "@/server/services/rate-limit-service";
import { verifyTurnstile } from "@/server/services/turnstile-service";

type Parsed<T> = { ok: true; data: T } | { ok: false; fieldErrors: Record<string, string> };
export type Guarded<T> = { ok: true; data: T } | { ok: false; response: Response };

type GuardOptions<T> = {
  /** Which limit applies to this form (see src/lib/rate-limits.ts). */
  policy: RateLimitPolicy;
  /** Checks the form fields. The Turnstile token has already been taken out. */
  parse: (fields: unknown) => Parsed<T>;
  /** What to say when the rate limit cannot be checked. */
  unavailable: string;
};

/**
 * The security checks every public form goes through, cheapest first:
 * same site, small JSON body, form fields, rate limit, Turnstile. Fields are checked before Turnstile
 * so a typo does not use up a one-time token. It fails closed: if a check cannot run, the request is refused.
 * Returns the clean form data, or the response to send back.
 */
export async function guardPublicForm<T>(request: Request, { policy, parse, unavailable }: GuardOptions<T>): Promise<Guarded<T>> {
  const refuse = (response: Response): Guarded<T> => ({ ok: false, response });

  if (!isSameOrigin(request)) return refuse(errorJson(403, "forbidden", "That request was not allowed."));

  const read = await readJsonBody(request);
  if (!read.ok) return refuse(read.response);

  const isObject = typeof read.body === "object" && read.body !== null && !Array.isArray(read.body);
  const { turnstileToken, ...fields } = isObject ? (read.body as Record<string, unknown>) : { turnstileToken: undefined };

  const parsed = parse(isObject ? fields : read.body);
  if (!parsed.ok) {
    return refuse(errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: parsed.fieldErrors }));
  }

  const ip = clientIp(request.headers);
  try {
    if (!(await checkRateLimit(policy, ip)).allowed) {
      return refuse(errorJson(429, "rate_limited", "Too many attempts. Please wait a few minutes and try again."));
    }
  } catch {
    console.error(`${policy}: could not check the rate limit.`);
    return refuse(errorJson(503, "unavailable", unavailable));
  }

  const human = await verifyTurnstile(turnstileToken, ip);
  if (human === "failed") {
    return refuse(errorJson(400, "captcha_failed", "We could not confirm you are human. Please try the check again."));
  }
  if (human === "unavailable") {
    return refuse(errorJson(503, "captcha_unavailable", "The security check is unavailable right now. Please try again in a moment."));
  }

  return { ok: true, data: parsed.data };
}
