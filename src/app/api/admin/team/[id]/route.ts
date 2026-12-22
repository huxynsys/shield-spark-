import { revalidatePath } from "next/cache";
import { readTeamForm } from "@/server/admin-team-form";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { deleteTeamMember, saveTeamMember } from "@/server/services/team-admin-service";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = () => errorJson(404, "not_found", "We could not find that team member.");
/** Edits a team member (admin only). Same multipart form as adding, plus an optional "removePhoto" field. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const read = await readTeamForm(request);
  if (!read.ok) return read.response;
  try {
    const outcome = await saveTeamMember(id, read.data.fields, { file: read.data.photo, remove: read.data.removePhoto });
    if (outcome.status === "not_found") return NOT_FOUND();
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    await recordAdminAction(session.admin.id, "update", "team_member", id);
    revalidatePath("/team");
    return json({ status: "updated", member: outcome.member });
  } catch {
    console.error("admin: could not update a team member.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
/** Deletes a team member and their photo (admin only). The admin screen asks for confirmation first. */
export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  try {
    if ((await deleteTeamMember(id)) === "not_found") return NOT_FOUND();
    await recordAdminAction(session.admin.id, "delete", "team_member", id);
    revalidatePath("/team");
    return json({ status: "deleted" });
  } catch {
    console.error("admin: could not delete a team member.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
