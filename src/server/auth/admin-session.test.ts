import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn(), verifyAdminToken: vi.fn(), redirect: vi.fn((to: string) => { throw new Error(`redirect:${to}`); }) }));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: m.set, get: m.get }) }));
vi.mock("@/server/services/admin-auth-service", () => ({ verifyAdminToken: m.verifyAdminToken }));
import { clearAdminCookie, getAdmin, requireAdmin, requireAdminPage, SESSION_COOKIE, setAdminCookie } from "./admin-session";
describe("admin session", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  it("sets a httpOnly, secure, strict, site-wide cookie that lasts as long as the token", async () => {
    await setAdminCookie("tok", 3600);
    expect(m.set).toHaveBeenCalledWith(SESSION_COOKIE, "tok", { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 3600 });
    expect(SESSION_COOKIE.startsWith("__Host-")).toBe(true);
  });
  it("caps the cookie lifetime at 14 days", async () => {
    await setAdminCookie("tok", 10 ** 9);
    expect(m.set.mock.calls[0][2].maxAge).toBe(60 * 60 * 24 * 14);
  });
  it("clears the cookie", async () => {
    await clearAdminCookie();
    expect(m.set).toHaveBeenCalledWith(SESSION_COOKIE, "", expect.objectContaining({ maxAge: 0, httpOnly: true }));
  });
  it("getAdmin verifies the cookie token and returns null when verification fails or throws", async () => {
    m.get.mockReturnValue({ value: "tok" });
    m.verifyAdminToken.mockResolvedValue({ id: "u1", email: "a@mail.com" });
    expect(await getAdmin()).toEqual({ id: "u1", email: "a@mail.com" });
    expect(m.verifyAdminToken).toHaveBeenCalledWith("tok");
    m.verifyAdminToken.mockRejectedValue(new Error("down"));
    expect(await getAdmin()).toBeNull();
  });
  it("requireAdmin answers 401 without an admin", async () => {
    m.get.mockReturnValue(undefined);
    m.verifyAdminToken.mockResolvedValue(null);
    const result = await requireAdmin();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });
  it("requireAdminPage returns the admin, or redirects to the login page", async () => {
    m.get.mockReturnValue({ value: "tok" });
    m.verifyAdminToken.mockResolvedValue({ id: "u1", email: "a@mail.com" });
    expect(await requireAdminPage()).toEqual({ id: "u1", email: "a@mail.com" });
    m.verifyAdminToken.mockResolvedValue(null);
    await expect(requireAdminPage()).rejects.toThrow("redirect:/admin/login");
  });
});
