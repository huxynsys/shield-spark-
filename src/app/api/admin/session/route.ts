import { clearAdminCookie, readAdminToken, setAdminCookie } from "@/server/auth/admin-session";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { guardPublicForm } from "@/server/public-form";
import { endAdminSession, loginAdmin, parseLogin } from "@/server/services/admin-auth-service";
export const dynamic = "force-dynamic";
/**
 * Admin sign-in. Same checks as the public forms (same site, small JSON, rate limit, Turnstile), then Supabase Auth.
 * Every failure to sign in gives the same answer, so it never says whether the email exists or is an admin.
 */
export async function POST(request: Request) {
  const guarded = await guardPublicForm(request, {
    policy: "login",
    parse: parseLogin,
    unavailable: "Sign-in is temporarily unavailable. Please try again in a moment.",
  });
  if (!guarded.ok) return guarded.response;
  try {
    const session = await loginAdmin(guarded.data.email, guarded.data.password);
    if (!session) return errorJson(401, "invalid_credentials", "Email or password is incorrect.");
    await setAdminCookie(session.accessToken, session.expiresIn);
    return json({ status: "signed_in" });
  } catch {
    console.error("admin: sign-in failed because the auth service could not be reached.");
    return errorJson(503, "unavailable", SERVER_ERROR);
  }
}
/** Sign out: ends the session at Supabase, then removes the cookie. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");
  await endAdminSession(await readAdminToken());
  await clearAdminCookie();
  return json({ status: "signed_out" });
}
