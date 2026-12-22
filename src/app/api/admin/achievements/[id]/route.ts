import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, readJsonBody, SERVER_ERROR } from "@/server/http";
import { deleteAchievement, saveAchievement } from "@/server/services/content-admin-service";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = () => errorJson(404, "not_found", "We could not find that achievement.");
/** Edits an achievement (admin only). */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  try {
    const outcome = await saveAchievement(id, body.body);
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
