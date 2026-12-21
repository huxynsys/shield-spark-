import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ signInWithPassword: vi.fn(), getUser: vi.fn(), signOut: vi.fn() }));
vi.mock("@/server/supabase/public", () => ({ getSupabasePublic: () => ({ auth: { signInWithPassword: m.signInWithPassword } }) }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ auth: { getUser: m.getUser, admin: { signOut: m.signOut } } }) }));
import { findUserByToken, revokeSession, signInWithPassword } from "./admin-auth-repository";
const user = { id: "u1", email: "a@mail.com", app_metadata: { role: "admin" } };
describe("admin auth repository", () => {
  beforeEach(() => vi.resetAllMocks());
  it("returns the token, lifetime and role after a good sign-in", async () => {
    m.signInWithPassword.mockResolvedValue({ data: { session: { access_token: "tok", expires_in: 3600 }, user }, error: null });
    expect(await signInWithPassword("a@mail.com", "pw")).toEqual({ accessToken: "tok", expiresIn: 3600, user: { id: "u1", email: "a@mail.com", role: "admin" } });
  });
  it("returns null for rejected credentials and throws when the service fails", async () => {
    m.signInWithPassword.mockResolvedValue({ data: {}, error: { status: 400, message: "Invalid login credentials" } });
    expect(await signInWithPassword("a@mail.com", "bad")).toBeNull();
    m.signInWithPassword.mockResolvedValue({ data: {}, error: { status: 500, message: "boom" } });
    await expect(signInWithPassword("a@mail.com", "pw")).rejects.toThrow("Sign-in service failed.");
  });
  it("finds a user by token, or null when Supabase rejects it", async () => {
    m.getUser.mockResolvedValue({ data: { user }, error: null });
    expect(await findUserByToken("tok")).toEqual({ id: "u1", email: "a@mail.com", role: "admin" });
    m.getUser.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    expect(await findUserByToken("tok")).toBeNull();
  });
  it("revokes only this session, and throws when Supabase refuses", async () => {
    m.signOut.mockResolvedValue({ error: null });
    await revokeSession("tok");
    expect(m.signOut).toHaveBeenCalledWith("tok", "local");
    m.signOut.mockResolvedValue({ error: { message: "nope" } });
    await expect(revokeSession("tok")).rejects.toThrow("Session revoke failed.");
  });
});
