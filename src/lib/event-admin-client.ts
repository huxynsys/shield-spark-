import { sendForm, postForm, type FormFailure } from "./form-client";
export type SaveEventResult = { kind: "saved" } | FormFailure;
/** Sends the create-event form (text fields plus an optional banner file) to the admin API. */
export async function createEventRequest(form: FormData, send: typeof fetch = fetch): Promise<SaveEventResult> {
  const result = await postForm("/api/admin/events", form, send);
  return result.kind === "ok" ? { kind: "saved" } : result;
}
/** Sends the edit-event form to the admin API. */
export async function updateEventRequest(id: string, form: FormData, send: typeof fetch = fetch): Promise<SaveEventResult> {
  const result = await sendForm("PATCH", `/api/admin/events/${encodeURIComponent(id)}`, form, send);
  return result.kind === "ok" ? { kind: "saved" } : result;
}
/** Deletes an event. Returns an error message for the admin, or null when it worked. */
export async function deleteEventRequest(id: string, send: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await send(`/api/admin/events/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (response.ok) return null;
    const body: unknown = await response.json().catch(() => null);
    const message = typeof body === "object" && body !== null && "message" in body ? (body as { message: unknown }).message : null;
    return typeof message === "string" && message ? message.slice(0, 200) : "Something went wrong. Please try again.";
  } catch {
    return "We could not reach the server. Check your connection and try again.";
  }
}
