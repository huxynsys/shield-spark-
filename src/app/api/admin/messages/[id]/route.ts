import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, readJsonBody, SERVER_ERROR } from "@/server/http";
import { markMessage, readStateSchema } from "@/server/services/inbox-service";
export const dynamic = "force-dynamic";
/** Marks a message read or unread (admin only). Body: { "read": true | false }. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  const body = await readJsonBody(request);
  if (!body.ok) return body.response;
  const parsed = readStateSchema.safeParse(body.body);
  if (!parsed.success) return errorJson(400, "invalid", "Send { \"read\": true } or { \"read\": false }.");
  try {
    if ((await markMessage(id, parsed.data.read)) === "not_found") return errorJson(404, "not_found", "We could not find that message.");
    await recordAdminAction(session.admin.id, "update", "message", id);
    return json({ status: "updated", read: parsed.data.read });
  } catch {
    console.error("admin: could not update a message.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
