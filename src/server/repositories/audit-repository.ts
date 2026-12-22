import "server-only";
import { z } from "zod";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import { AUDIT_ACTIONS, AUDIT_TARGETS, type AuditAction, type AuditEntry, type AuditTarget } from "@/types/audit";
import { parseRows, timestamp } from "./row-parsing";

const COLUMNS = "id,at,admin_id,action,target_type,target_id";
const rowSchema = z.object({
  id: z.number().int(),
  at: timestamp,
  admin_id: z.string().nullable(),
  action: z.enum(AUDIT_ACTIONS),
  target_type: z.enum(AUDIT_TARGETS).nullable(),
  target_id: z.string().nullable(),
});

export type NewAuditRow = { adminId: string | null; action: AuditAction; targetType?: AuditTarget; targetId?: string; ipHash?: string };

export async function insertAuditEntry(entry: NewAuditRow): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("admin_audit_log")
    .insert({ admin_id: entry.adminId, action: entry.action, target_type: entry.targetType ?? null, target_id: entry.targetId ?? null, ip_hash: entry.ipHash ?? null });
  if (error) throw new Error("Could not record an audit entry.", { cause: error });
}

/** One page, newest first, plus the total. The caller checks the admin first. */
export async function findAuditEntries(limit: number, offset: number): Promise<{ entries: AuditEntry[]; total: number }> {
  const { data, error, count } = await getSupabaseAdmin()
    .from("admin_audit_log")
    .select(COLUMNS, { count: "exact" })
    .order("at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error("Could not read the audit log.", { cause: error });
  const entries = parseRows(rowSchema, data, "audit log").map((row) => ({
    id: row.id,
    at: new Date(row.at).toISOString(),
    adminId: row.admin_id,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
  }));
  return { entries, total: count ?? entries.length };
}

/** Deletes entries older than 6 months (the database function holds the period). Returns how many went. */
export async function purgeOldAuditEntries(): Promise<number> {
  const { data, error } = await getSupabaseAdmin().rpc("purge_admin_audit_log");
  const parsed = z.number().int().nonnegative().safeParse(data);
  if (error || !parsed.success) throw new Error("Could not purge the audit log.", { cause: error });
  return parsed.data;
}
