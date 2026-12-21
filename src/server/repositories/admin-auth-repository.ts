import "server-only";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import { getSupabasePublic } from "@/server/supabase/public";
export type AuthUser = { id: string; email: string; role: unknown };
export type SignedIn = { accessToken: string; expiresIn: number; user: AuthUser };
const toUser = (user: { id: string; email?: string; app_metadata?: Record<string, unknown> }): AuthUser => ({
  id: user.id,
  email: user.email ?? "",
  role: user.app_metadata?.role,
});
/** Password sign-in with Supabase Auth. Returns null for wrong credentials; throws if Supabase cannot be reached. */
export async function signInWithPassword(email: string, password: string): Promise<SignedIn | null> {
  const { data, error } = await getSupabasePublic().auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status && error.status >= 400 && error.status < 500) return null;
    throw new Error("Sign-in service failed.", { cause: error });
  }
  if (!data.session) return null;
  return { accessToken: data.session.access_token, expiresIn: data.session.expires_in, user: toUser(data.user) };
}
/** Asks Supabase Auth whether the token is valid (not expired, not revoked). Null when it is not. */
export async function findUserByToken(accessToken: string): Promise<AuthUser | null> {
  const { data, error } = await getSupabaseAdmin().auth.getUser(accessToken);
  if (error || !data.user) return null;
  return toUser(data.user);
}

/** Ends this session at Supabase, so the token stops working at once instead of at expiry. Throws if Supabase refuses. */
export async function revokeSession(accessToken: string): Promise<void> {
  const { error } = await getSupabaseAdmin().auth.admin.signOut(accessToken, "local");
  if (error) throw new Error("Session revoke failed.", { cause: error });
}
