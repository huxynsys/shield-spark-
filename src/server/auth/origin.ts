import "server-only";

/**
 * Cross-site request protection for browser POSTs. When a browser sends an Origin header, its host must be
 * the host the request was sent to. Requests with no Origin (tools like curl) are allowed: they are not
 * browser requests, so there is no logged-in visitor to hijack. Other checks (JSON only, Turnstile, rate limits) still apply.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
