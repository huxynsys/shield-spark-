import "server-only";
import { BANNER_MAX_BYTES } from "@/lib/banner";
import { errorJson } from "@/server/http";
/** The banner plus a little room for the text fields. */
const MAX_REQUEST_BYTES = BANNER_MAX_BYTES + 32 * 1024;
const NUMBER_FIELDS = new Set(["capacity"]);
export type EventFormData = { fields: Record<string, unknown>; banner: File | null; removeBanner: boolean };
type Read = { ok: true; data: EventFormData } | { ok: false; response: Response };
/**
 * Reads the multipart event form that both create and edit send: size and type first, then the fields.
 * Unknown fields are kept so the strict schema can refuse them. "removeBanner" is an instruction, not event data.
 */
export async function readEventForm(request: Request): Promise<Read> {
  const refuse = (response: Response): Read => ({ ok: false, response });
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) {
    return refuse(errorJson(415, "unsupported_media_type", "Send the event as a form."));
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) {
    return refuse(errorJson(413, "too_large", "The banner must be 500 KB or smaller."));
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return refuse(errorJson(400, "invalid", "We could not read that form."));
  }
  const fields: Record<string, unknown> = {};
  let banner: File | null = null;
  let removeBanner = false;
  const bad = () => refuse(errorJson(400, "invalid", "Something is wrong with the form.", { fieldErrors: { form: "Something is wrong with the form." } }));
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") {
      if (key !== "banner" || banner) return bad();
      if (value.size > 0) banner = value;
      continue;
    }
    if (key === "removeBanner") {
      removeBanner = value === "true";
      continue;
    }
    if (key in fields) return bad();
    fields[key] = NUMBER_FIELDS.has(key) && value.trim() !== "" ? Number(value) : value;
  }
  return { ok: true, data: { fields, banner, removeBanner } };
}
