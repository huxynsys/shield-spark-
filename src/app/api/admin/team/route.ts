import { revalidatePath } from "next/cache";
import { readTeamForm } from "@/server/admin-team-form";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { saveTeamMember } from "@/server/services/team-admin-service";
export const dynamic = "force-dynamic";
/** Adds a team member (admin only). Multipart form: the fields plus an optional "photo" file. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const read = await readTeamForm(request);
  if (!read.ok) return read.response;
  try {
    const outcome = await saveTeamMember(null, read.data.fields, { file: read.data.photo, remove: false });
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    if (outcome.status === "not_found") return errorJson(404, "not_found", "We could not find that team member.");
    await recordAdminAction(session.admin.id, "create", "team_member", outcome.member.id);
    revalidatePath("/team");
    return json({ status: "created", member: outcome.member }, 201);
  } catch {
    console.error("admin: could not add a team member.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
