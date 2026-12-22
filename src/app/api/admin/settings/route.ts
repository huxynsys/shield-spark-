import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, readJsonBody, SERVER_ERROR } from "@/server/http";
import { saveSettings } from "@/server/services/content-admin-service";
export const dynamic = "force-dynamic";
/** Saves the public contact email and social links (admin only). A blank value removes that setting. */
export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  try {
    const outcome = await saveSettings(body.body);
    if (outcome.status === "invalid") return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    await recordAdminAction(session.admin.id, "update", "settings");
    revalidatePath("/", "layout");
    return json({ status: "saved" });
  } catch {
    console.error("admin: could not save the settings.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
