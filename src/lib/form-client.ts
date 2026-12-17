export type FormFailure = { kind: "invalid"; fieldErrors: Record<string, string> } | { kind: "failed"; message: string };
export type PostResult = { kind: "ok"; body: unknown } | FormFailure;

const GENERIC = "Something went wrong. Please try again.";
const NETWORK = "We could not reach the server. Check your connection and try again.";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function stringRecord(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) return null;
  const result: Record<string, string> = {};
  for (const [key, text] of Object.entries(value)) if (typeof text === "string") result[key] = text.slice(0, 200);
  return Object.keys(result).length > 0 ? result : null;
}

/**
 * Sends to our API: JSON for a plain object, multipart for FormData (the browser sets that header and its boundary).
 * A 2xx answer is "ok"; everything else becomes a message the form can show.
 */
export async function sendForm(method: "POST" | "PATCH", url: string, payload: object, send: typeof fetch = fetch): Promise<PostResult> {
  let response: Response;
  try {
    response =
      payload instanceof FormData
        ? await send(url, { method, body: payload })
        : await send(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  } catch {
    return { kind: "failed", message: NETWORK };
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return { kind: "ok", body };
  if (isRecord(body) && body.error === "invalid") {
    const fieldErrors = stringRecord(body.fieldErrors);
    if (fieldErrors) return { kind: "invalid", fieldErrors };
  }
  const message = isRecord(body) && typeof body.message === "string" && body.message ? body.message.slice(0, 200) : GENERIC;
  return { kind: "failed", message };
}
/** POSTs to our API. See sendForm. */
export const postForm = (url: string, payload: object, send: typeof fetch = fetch): Promise<PostResult> => sendForm("POST", url, payload, send);

/** Sends DELETE to our API. Returns an error message for the admin, or null when it worked. */
export async function deleteRequest(url: string, send: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await send(url, { method: "DELETE" });
    if (response.ok) return null;
    const body: unknown = await response.json().catch(() => null);
    return isRecord(body) && typeof body.message === "string" && body.message ? body.message.slice(0, 200) : GENERIC;
  } catch {
    return NETWORK;
  }
}
