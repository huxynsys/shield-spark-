import "server-only";
import { BANNER_MAX_BYTES, BANNER_MAX_LABEL } from "@/lib/banner";
import { errorJson } from "@/server/http";
/** The image plus a little room for the text fields. */
const MAX_REQUEST_BYTES = BANNER_MAX_BYTES + 32 * 1024;
export type ImageFormOptions = {
  /** Name of the file field, for example "banner". */
  fileField: string;
  /** Name of the "remove the current image" instruction, for example "removeBanner". */
  removeField: string;
  /** Fields sent as text that the schema expects as numbers. */
  numberFields?: readonly string[];
  /** What the admin is saving, for messages: "event", "team member". */
  noun: string;
  /** What the file is called in messages: "banner", "photo". */
  fileNoun: string;
};
export type ImageFormData = { fields: Record<string, unknown>; file: File | null; remove: boolean };
type Read = { ok: true; data: ImageFormData } | { ok: false; response: Response };
/**
 * Reads a multipart admin form with one optional image: size and type first, then the fields.
 * Unknown fields are kept so the strict schema can refuse them. The remove field is an instruction, not data.
 */
export async function readImageForm(request: Request, options: ImageFormOptions): Promise<Read> {
  const refuse = (response: Response): Read => ({ ok: false, response });
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) {
    return refuse(errorJson(415, "unsupported_media_type", `Send the ${options.noun} as a form.`));
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) {
    return refuse(errorJson(413, "too_large", `The ${options.fileNoun} must be ${BANNER_MAX_LABEL} or smaller.`));
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return refuse(errorJson(400, "invalid", "We could not read that form."));
  }
  const numbers = new Set(options.numberFields);
  const fields: Record<string, unknown> = {};
  let file: File | null = null;
  let remove = false;
  const bad = () => refuse(errorJson(400, "invalid", "Something is wrong with the form.", { fieldErrors: { form: "Something is wrong with the form." } }));
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") {
      if (key !== options.fileField || file) return bad();
      if (value.size > 0) file = value;
      continue;
    }
    if (key === options.removeField) {
      remove = value === "true";
      continue;
    }
    if (key in fields) return bad();
    fields[key] = numbers.has(key) && value.trim() !== "" ? Number(value) : value;
  }
  return { ok: true, data: { fields, file, remove } };
}
