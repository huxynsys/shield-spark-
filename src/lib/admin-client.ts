import { postForm, type FormFailure } from "./form-client";
export type LoginResult = { kind: "signed_in" } | FormFailure;
export async function signIn(
  payload: { email: string; password: string; turnstileToken: string },
  send: typeof fetch = fetch,
): Promise<LoginResult> {
  const result = await postForm("/api/admin/session", payload, send);
  return result.kind === "ok" ? { kind: "signed_in" } : result;
}
/** Removes the session cookie. Returns false when the server could not be reached or refused. */
export async function signOut(send: typeof fetch = fetch): Promise<boolean> {
  try {
    return (await send("/api/admin/session", { method: "DELETE" })).ok;
  } catch {
    return false;
  }
}
