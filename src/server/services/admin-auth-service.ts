import "server-only";
import { loginSchema } from "@/lib/schemas/admin";
import { fieldErrors } from "@/server/field-errors";
import { findUserByToken, revokeSession, signInWithPassword } from "@/server/repositories/admin-auth-repository";
export type AdminUser = { id: string; email: string };
export type ParsedLogin = { ok: true; data: { email: string; password: string } } | { ok: false; fieldErrors: Record<string, string> };
export const parseLogin = (input: unknown): ParsedLogin => {
  const parsed = loginSchema.safeParse(input);
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, fieldErrors: fieldErrors(parsed.error) };
};
/** Only users whose app_metadata.role is "admin" count. Users cannot edit app_metadata themselves. */
const isAdminRole = (role: unknown) => role === "admin";
/**
 * Signs an admin in. Wrong password, unknown email and a valid non-admin account all give null,
 * so the answer never reveals which accounts exist.
 */
export async function loginAdmin(email: string, password: string): Promise<{ accessToken: string; expiresIn: number; admin: AdminUser } | null> {
  const signedIn = await signInWithPassword(email, password);
  if (!signedIn || !isAdminRole(signedIn.user.role)) return null;
  return { accessToken: signedIn.accessToken, expiresIn: signedIn.expiresIn, admin: { id: signedIn.user.id, email: signedIn.user.email } };
}
/** The admin behind a session token, or null. Checked against Supabase Auth on every call. */
export async function verifyAdminToken(token: string | undefined): Promise<AdminUser | null> {
  if (!token || token.length > 4096) return null;
  const user = await findUserByToken(token);
  return user && isAdminRole(user.role) ? { id: user.id, email: user.email } : null;
}

/**
 * Ends the admin's session at Supabase. Never throws: the cookie is cleared whatever happens here.
 * If Supabase cannot be reached, the token still stops working when it expires.
 */
export async function endAdminSession(token: string | undefined): Promise<void> {
  if (!token || token.length > 4096) return;
  try {
    await revokeSession(token);
  } catch {
    console.error("admin: could not end the session at the auth service; it will expire on its own.");
  }
}
