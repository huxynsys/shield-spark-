export const AUDIT_ACTIONS = ["sign_in", "sign_in_failed", "sign_out", "create", "update", "delete", "export"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export const AUDIT_TARGETS = ["event", "team_member", "achievement", "settings", "message", "registrations"] as const;
export type AuditTarget = (typeof AUDIT_TARGETS)[number];

/** One activity-log entry as the admin area shows it. It holds no email, password, token or raw IP. */
export type AuditEntry = {
  id: number;
  at: string;
  adminId: string | null;
  action: AuditAction;
  targetType: AuditTarget | null;
  targetId: string | null;
};
