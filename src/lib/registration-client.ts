export type RegistrationPayload = { name: string; email: string; turnstileToken: string };

/**
 * registered: saved. invalid: show these messages beside the fields (the security token was not used).
 * failed: show the message above the form (the token may be used, so get a new one).
 */
export type SubmitResult =
  | { kind: "registered"; spotsLeft: number }
  | { kind: "invalid"; fieldErrors: Record<string, string> }
  | { kind: "failed"; message: string };

const GENERIC = "Something went wrong. Please try again.";
const NETWORK = "We could not reach the server. Check your connection and try again.";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function stringRecord(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) return null;
  const result: Record<string, string> = {};
  for (const [key, text] of Object.entries(value)) if (typeof text === "string") result[key] = text.slice(0, 200);
  return Object.keys(result).length > 0 ? result : null;
}

/** Sends a registration to our API and turns every kind of answer into something the form can show. */
export async function submitRegistration(
  eventId: string,
  payload: RegistrationPayload,
  send: typeof fetch = fetch,
): Promise<SubmitResult> {
  let response: Response;
  try {
    response = await send(`/api/events/${encodeURIComponent(eventId)}/registrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return { kind: "failed", message: NETWORK };
  }

  const body: unknown = await response.json().catch(() => null);

  if (response.status === 201 && isRecord(body) && body.status === "registered") {
    return { kind: "registered", spotsLeft: typeof body.spotsLeft === "number" ? body.spotsLeft : 0 };
  }
  if (isRecord(body) && body.error === "invalid") {
    const fieldErrors = stringRecord(body.fieldErrors);
    if (fieldErrors) return { kind: "invalid", fieldErrors };
  }
  const message = isRecord(body) && typeof body.message === "string" && body.message ? body.message.slice(0, 200) : GENERIC;
  return { kind: "failed", message };
}
