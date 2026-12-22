import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, readJsonBody, SERVER_ERROR } from "@/server/http";
import { saveAchievement } from "@/server/services/content-admin-service";
export const dynamic = "force-dynamic";
/** Adds an achievement (admin only). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  try {
    const outcome = await saveAchievement(null, body.body);
    if (outcome.status === "invalid") return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    if (outcome.status === "not_found") return errorJson(404, "not_found", "We could not find that achievement.");
    await recordAdminAction(session.admin.id, "create", "achievement", outcome.achievement.id);
    revalidatePath("/");
    return json({ status: "created", achievement: outcome.achievement }, 201);
  } catch {
    console.error("admin: could not add an achievement.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
