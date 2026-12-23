import { isRecord, postForm } from "./form-client";

const GENERIC_FAILURE = "Something went wrong. Please try again.";
export type RegistrationPayload = {
  name: string;
  email: string;
  linkedinUrl: string;
  participantType: string;
  organisation: string;
  /** Sent only for events that ask for a CNIC. */
  cnic?: string;
  turnstileToken: string;
};

/**
 * registered: saved. invalid: show these messages beside the fields (the security token was not used).
 * failed: show the message above the form (the token may be used, so get a new one).
 */
export type SubmitResult =
  | { kind: "registered"; spotsLeft: number }
  | { kind: "invalid"; fieldErrors: Record<string, string> }
  | { kind: "failed"; message: string };


/** Sends a registration to our API and turns every kind of answer into something the form can show. */
export async function submitRegistration(
  eventId: string,
  payload: RegistrationPayload,
  send: typeof fetch = fetch,
): Promise<SubmitResult> {
  const result = await postForm(`/api/events/${encodeURIComponent(eventId)}/registrations`, payload, send);
  if (result.kind !== "ok") return result;
  if (isRecord(result.body) && result.body.status === "registered") {
    return { kind: "registered", spotsLeft: typeof result.body.spotsLeft === "number" ? result.body.spotsLeft : 0 };
  }
  return { kind: "failed", message: GENERIC_FAILURE };
}
