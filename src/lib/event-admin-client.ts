import { postForm, type FormFailure } from "./form-client";
export type CreateEventResult = { kind: "created" } | FormFailure;
/** Sends the create-event form (text fields plus an optional banner file) to the admin API. */
export async function createEventRequest(form: FormData, send: typeof fetch = fetch): Promise<CreateEventResult> {
  const result = await postForm("/api/admin/events", form, send);
  return result.kind === "ok" ? { kind: "created" } : result;
}
