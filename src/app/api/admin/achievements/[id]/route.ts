import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { readAchievementForm } from "@/server/admin-achievement-form";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { deleteAchievement, saveAchievement } from "@/server/services/content-admin-service";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = () => errorJson(404, "not_found", "We could not find that achievement.");
/** Edits an achievement (admin only). Same form as adding, plus an optional "removeImage" field. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const read = await readAchievementForm(request);
  if (!read.ok) return read.response;
  try {
    const outcome = await saveAchievement(id, read.data.fields, { file: read.data.image, remove: read.data.removeImage });
    if (outcome.status === "not_found") return NOT_FOUND();
    if (outcome.status === "invalid") return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    await recordAdminAction(session.admin.id, "update", "achievement", id);
    revalidatePath("/");
    return json({ status: "updated", achievement: outcome.achievement });
  } catch {
    console.error("admin: could not update an achievement.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
/** Deletes an achievement (admin only). The admin screen asks for confirmation first. */
export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  try {
    if ((await deleteAchievement(id)) === "not_found") return NOT_FOUND();
    await recordAdminAction(session.admin.id, "delete", "achievement", id);
    revalidatePath("/");
    return json({ status: "deleted" });
  } catch {
    console.error("admin: could not delete an achievement.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
