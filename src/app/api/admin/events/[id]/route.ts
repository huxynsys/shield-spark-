import { revalidatePath } from "next/cache";
import { readEventForm } from "@/server/admin-event-form";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { deleteEvent, updateEvent } from "@/server/services/event-admin-service";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = () => errorJson(404, "not_found", "We could not find that event.");
function refresh(id: string) {
  revalidatePath("/");
  revalidatePath("/events");
  revalidatePath(`/events/${id}`);
}
/** Edits an event (admin only). Same multipart form as creating, plus an optional "removeBanner" field. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const read = await readEventForm(request);
  if (!read.ok) return read.response;
  try {
    const outcome = await updateEvent(id, read.data.fields, { file: read.data.banner, remove: read.data.removeBanner });
    if (outcome.status === "not_found") return NOT_FOUND();
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    await recordAdminAction(session.admin.id, "update", "event", id);
    refresh(id);
    return json({ status: "updated", event: outcome.event });
  } catch {
    console.error("admin: could not update an event.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
/** Deletes an event and its registrations (admin only). The admin screen asks for confirmation first. */
export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  try {
    if ((await deleteEvent(id)) === "not_found") return NOT_FOUND();
    await recordAdminAction(session.admin.id, "delete", "event", id);
    refresh(id);
    return json({ status: "deleted" });
  } catch {
    console.error("admin: could not delete an event.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
