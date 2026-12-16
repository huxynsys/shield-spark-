import { revalidatePath } from "next/cache";
import { BANNER_MAX_BYTES } from "@/lib/banner";
import { requireAdmin } from "@/server/auth/admin-session";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { createEvent } from "@/server/services/event-admin-service";
export const dynamic = "force-dynamic";
/** The banner plus a little room for the text fields. */
const MAX_REQUEST_BYTES = BANNER_MAX_BYTES + 32 * 1024;
const NUMBER_FIELDS = new Set(["capacity"]);
/** Turns form data into a plain object for zod. Unknown fields are kept so the strict schema can refuse them. */
function readFields(form: FormData): { fields: Record<string, unknown>; banner: File | null } | null {
  const fields: Record<string, unknown> = {};
  let banner: File | null = null;
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") {
      if (key !== "banner" || banner) return null;
      if (value.size > 0) banner = value;
      continue;
    }
    if (key in fields) return null;
    fields[key] = NUMBER_FIELDS.has(key) && value.trim() !== "" ? Number(value) : value;
  }
  return { fields, banner };
}
/**
 * Creates an event (admin only). Multipart form: the event fields plus an optional "banner" file.
 * Order: same site, admin session, size, fields and banner, then store and save.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) {
    return errorJson(415, "unsupported_media_type", "Send the event as a form.");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) {
    return errorJson(413, "too_large", "The banner must be 500 KB or smaller.");
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorJson(400, "invalid", "We could not read that form.");
  }
  const read = readFields(form);
  if (!read) return errorJson(400, "invalid", "Something is wrong with the form.", { fieldErrors: { form: "Something is wrong with the form." } });
  try {
    const outcome = await createEvent(read.fields, read.banner, session.admin.id);
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    revalidatePath("/");
    revalidatePath("/events");
    return json({ status: "created", event: outcome.event }, 201);
  } catch {
    console.error("admin: could not create an event.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
