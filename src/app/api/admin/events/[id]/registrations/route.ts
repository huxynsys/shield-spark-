import { requireAdmin } from "@/server/auth/admin-session";
import { recordAdminAction } from "@/server/services/audit-service";
import { errorJson, SERVER_ERROR } from "@/server/http";
import { exportRegistrationsCsv } from "@/server/services/registration-admin-service";
export const dynamic = "force-dynamic";
/** Downloads an event's registrations as CSV (admin only). The file holds personal data, so it is never cached. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireAdmin();
  if (!session.ok) return session.response;
  try {
    const file = await exportRegistrationsCsv(id);
    if (!file) return errorJson(404, "not_found", "We could not find that event.");
    await recordAdminAction(session.admin.id, "export", "registrations", id);
    return new Response(file.csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${file.filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error("admin: could not export registrations.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
