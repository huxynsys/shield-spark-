import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { errorJson } from "@/server/http";
import { verifyAdminToken, type AdminUser } from "@/server/services/admin-auth-service";
/** The "__Host-" prefix makes browsers require Secure, Path=/ and no Domain, so other sites cannot set it. */
export const SESSION_COOKIE = "__Host-ss_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14;
export async function setAdminCookie(token: string, expiresIn: number): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: Math.max(60, Math.min(Math.floor(expiresIn), MAX_AGE_SECONDS)),
  });
}
/** The raw session token from the cookie, for sign-out. */
export async function readAdminToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
export async function clearAdminCookie(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0 });
}
/** The signed-in admin, or null. For pages and handlers that decide for themselves what to do. */
export async function getAdmin(): Promise<AdminUser | null> {
  // Read the cookie outside the try: Next.js signals "this page is dynamic" by throwing from cookies(), and that must pass through.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    return await verifyAdminToken(token);
  } catch {
    console.error("admin: could not verify the session.");
    return null;
  }
}
/** For admin API routes: the admin, or the 401 response to return. Every admin route starts with this. */
export async function requireAdmin(): Promise<{ ok: true; admin: AdminUser } | { ok: false; response: Response }> {
  const admin = await getAdmin();
  return admin ? { ok: true, admin } : { ok: false, response: errorJson(401, "unauthorized", "Please sign in.") };
}
/**
 * For admin pages that read private data: the admin, or a redirect to the login page.
 * Every such page calls this itself. The layout check alone is not enough, because Next.js can render
 * a page without re-running its layout.
 */
export async function requireAdminPage(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
