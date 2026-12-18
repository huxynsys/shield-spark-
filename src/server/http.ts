import "server-only";

/** A JSON response that browsers and CDNs must never cache (answers depend on the visitor and on live data). */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** An error response in the shape the forms expect: a short code and a message for people. */
export function errorJson(status: number, error: string, message: string, extra: Record<string, unknown> = {}): Response {
  return json({ error, message, ...extra }, status);
}

/** The message for any unexpected failure. It never says what went wrong inside. */
export const SERVER_ERROR = "Something went wrong on our side. Please try again.";

const MAX_BODY_BYTES = 4096;

type BodyResult = { ok: true; body: unknown } | { ok: false; response: Response };

/** Reads a small JSON body. Refuses other content types, oversized bodies and invalid JSON before any other work. */
export async function readJsonBody(request: Request, maxBytes = MAX_BODY_BYTES): Promise<BodyResult> {
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return { ok: false, response: errorJson(415, "unsupported_media_type", "Send the form as JSON.") };
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) {
    return { ok: false, response: errorJson(413, "too_large", "That request is too large.") };
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    return { ok: false, response: errorJson(413, "too_large", "That request is too large.") };
  }
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false, response: errorJson(400, "invalid_json", "We could not read that request. Please reload the page and try again.") };
  }
}
