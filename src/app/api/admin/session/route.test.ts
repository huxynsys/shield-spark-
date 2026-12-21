import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  verifyTurnstile: vi.fn(),
  loginAdmin: vi.fn(),
  setAdminCookie: vi.fn(),
  clearAdminCookie: vi.fn(),
  readAdminToken: vi.fn(),
  endAdminSession: vi.fn(),
}));
vi.mock("@/server/services/rate-limit-service", () => ({ checkRateLimit: m.checkRateLimit }));
vi.mock("@/server/services/turnstile-service", () => ({ verifyTurnstile: m.verifyTurnstile }));
vi.mock("@/server/auth/admin-session", () => ({ setAdminCookie: m.setAdminCookie, clearAdminCookie: m.clearAdminCookie, readAdminToken: m.readAdminToken }));
vi.mock("@/server/services/admin-auth-service", async () => {
  const actual = await vi.importActual<typeof import("@/server/services/admin-auth-service")>("@/server/services/admin-auth-service");
  return { ...actual, loginAdmin: m.loginAdmin, endAdminSession: m.endAdminSession };
});
import { DELETE, POST } from "./route";
const valid = { email: "admin@mail.com", password: "correct horse", turnstileToken: "token-1" };
const post = (body: unknown) =>
  POST(
    new Request("https://shieldspark.org/api/admin/session", {
      method: "POST",
      headers: { "content-type": "application/json", host: "shieldspark.org", "x-real-ip": "203.0.113.7" },
      body: JSON.stringify(body),
    }),
  );
describe("POST /api/admin/session", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.checkRateLimit.mockResolvedValue({ allowed: true });
    m.verifyTurnstile.mockResolvedValue("passed");
    m.loginAdmin.mockResolvedValue({ accessToken: "tok", expiresIn: 3600, admin: { id: "u1", email: "admin@mail.com" } });
  });
  it("signs in an admin and sets the cookie, without putting the token in the body", async () => {
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "signed_in" });
    expect(m.loginAdmin).toHaveBeenCalledWith("admin@mail.com", "correct horse");
    expect(m.setAdminCookie).toHaveBeenCalledWith("tok", 3600);
  });
  it("gives one generic 401 for wrong credentials and sets no cookie", async () => {
    m.loginAdmin.mockResolvedValue(null);
    const response = await post(valid);
    expect(response.status).toBe(401);
    expect((await response.json()).message).toBe("Email or password is incorrect.");
    expect(m.setAdminCookie).not.toHaveBeenCalled();
  });
  it("uses the login rate limit and refuses when it is exceeded", async () => {
    m.checkRateLimit.mockResolvedValue({ allowed: false });
    expect((await post(valid)).status).toBe(429);
    expect(m.checkRateLimit).toHaveBeenCalledWith("login", "203.0.113.7");
    expect(m.loginAdmin).not.toHaveBeenCalled();
  });
  it("refuses a failed Turnstile check and never tries the password", async () => {
    m.verifyTurnstile.mockResolvedValue("failed");
    expect((await post(valid)).status).toBe(400);
    expect(m.loginAdmin).not.toHaveBeenCalled();
  });
  it("rejects a bad email with field errors before using the rate limit", async () => {
    const response = await post({ ...valid, email: "nope" });
    expect(response.status).toBe(400);
    expect(m.checkRateLimit).not.toHaveBeenCalled();
  });
  it("answers 503 without details, and logs no email or password, when the auth service fails", async () => {
    m.loginAdmin.mockRejectedValue(new Error("down for admin@mail.com correct horse"));
    expect((await post(valid)).status).toBe(503);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/admin@mail|correct horse/);
  });
});
describe("DELETE /api/admin/session", () => {
  beforeEach(() => vi.resetAllMocks());
  it("ends the session at Supabase and clears the cookie for a same-site request", async () => {
    m.readAdminToken.mockResolvedValue("token-abc");
    const request = new Request("https://shieldspark.org/api/admin/session", { method: "DELETE", headers: { host: "shieldspark.org", origin: "https://shieldspark.org" } });
    expect((await DELETE(request)).status).toBe(200);
    expect(m.endAdminSession).toHaveBeenCalledWith("token-abc");
    expect(m.clearAdminCookie).toHaveBeenCalled();
  });
  it("refuses a cross-site request", async () => {
    const request = new Request("https://shieldspark.org/api/admin/session", { method: "DELETE", headers: { host: "shieldspark.org", origin: "https://evil.example" } });
    expect((await DELETE(request)).status).toBe(403);
    expect(m.endAdminSession).not.toHaveBeenCalled();
    expect(m.clearAdminCookie).not.toHaveBeenCalled();
  });
});
