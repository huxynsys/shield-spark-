import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { readEventForm } from "@/server/admin-event-form";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { createEvent } from "@/server/services/event-admin-service";
export const dynamic = "force-dynamic";
/**
 * Creates an event (admin only). Multipart form: the event fields plus an optional "banner" file.
 * Order: same site, admin session, size, fields and banner, then store and save.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const read = await readEventForm(request);
  if (!read.ok) return read.response;
  try {
    const outcome = await createEvent(read.data.fields, read.data.banner, session.admin.id);
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    await recordAdminAction(session.admin.id, "create", "event", outcome.event.id);
    revalidatePath("/");
    revalidatePath("/events");
    return json({ status: "created", event: outcome.event }, 201);
  } catch {
    console.error("admin: could not create an event.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
