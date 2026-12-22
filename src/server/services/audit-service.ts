import "server-only";
import { hashIp } from "@/server/auth/client-ip";
import { findAuditEntries, insertAuditEntry, purgeOldAuditEntries } from "@/server/repositories/audit-repository";
import type { AuditAction, AuditEntry, AuditTarget } from "@/types/audit";

export const AUDIT_PAGE_SIZE = 50;

/**
 * Records what an admin did. Never throws: a logging failure must not undo or block the action itself.
 * Only IDs are stored, never names, emails or message text.
 */
export async function recordAdminAction(adminId: string, action: Exclude<AuditAction, "sign_in_failed">, targetType?: AuditTarget, targetId?: string): Promise<void> {
  await safeInsert({ adminId, action, targetType, targetId: targetId?.slice(0, 100) });
}

/** A sign-in that was refused. No email is kept, only a hash of the visitor's IP. */
export async function recordFailedSignIn(ip: string): Promise<void> {
  await safeInsert({ adminId: null, action: "sign_in_failed", ipHash: ip === "unknown" ? undefined : hashIp(ip) });
}

/** A successful sign-in, with the same IP hash, so a sign-in from an unusual place can be spotted. */
export async function recordSignIn(adminId: string, ip: string): Promise<void> {
  await safeInsert({ adminId, action: "sign_in", ipHash: ip === "unknown" ? undefined : hashIp(ip) });
}

async function safeInsert(entry: Parameters<typeof insertAuditEntry>[0]): Promise<void> {
  try {
    await insertAuditEntry(entry);
  } catch {
    console.error(`audit: could not record a ${entry.action} entry.`);
  }
}

export async function listAuditLog(pageInput: unknown): Promise<{ entries: AuditEntry[]; page: number; pageCount: number }> {
  const parsed = Number(pageInput);
  const page = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10_000 ? parsed : 1;
  const { entries, total } = await findAuditEntries(AUDIT_PAGE_SIZE, (page - 1) * AUDIT_PAGE_SIZE);
  return { entries, page, pageCount: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)) };
}

/** Called by the daily job. Removes entries older than 6 months. */
export const purgeAuditLog = (): Promise<number> => purgeOldAuditEntries();
