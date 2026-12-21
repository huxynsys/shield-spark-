import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ signInWithPassword: vi.fn(), findUserByToken: vi.fn(), revokeSession: vi.fn() }));
vi.mock("@/server/repositories/admin-auth-repository", () => m);
import { endAdminSession, loginAdmin, parseLogin, verifyAdminToken } from "./admin-auth-service";
const signed = (role: unknown) => ({ accessToken: "tok", expiresIn: 3600, user: { id: "u1", email: "a@mail.com", role } });
describe("admin auth service", () => {
  beforeEach(() => vi.resetAllMocks());
  it("parseLogin returns clean data or field errors", () => {
    expect(parseLogin({ email: "A@Mail.com", password: "pw" })).toEqual({ ok: true, data: { email: "a@mail.com", password: "pw" } });
    expect(parseLogin({ email: "x", password: "" })).toMatchObject({ ok: false, fieldErrors: { email: expect.any(String) } });
  });
  it("signs in an admin", async () => {
    m.signInWithPassword.mockResolvedValue(signed("admin"));
    expect(await loginAdmin("a@mail.com", "pw")).toEqual({ accessToken: "tok", expiresIn: 3600, admin: { id: "u1", email: "a@mail.com" } });
  });
  it.each([["a user with another role", signed("editor")], ["a user with no role", signed(undefined)], ["wrong credentials", null]])(
    "refuses %s with null",
    async (_n, answer) => {
      m.signInWithPassword.mockResolvedValue(answer);
      expect(await loginAdmin("a@mail.com", "pw")).toBeNull();
    },
  );
  it("verifies a token only for admins and ignores missing or oversized tokens", async () => {
    m.findUserByToken.mockResolvedValue({ id: "u1", email: "a@mail.com", role: "admin" });
    expect(await verifyAdminToken("tok")).toEqual({ id: "u1", email: "a@mail.com" });
    m.findUserByToken.mockResolvedValue({ id: "u2", email: "b@mail.com", role: "user" });
    expect(await verifyAdminToken("tok")).toBeNull();
    m.findUserByToken.mockResolvedValue(null);
    expect(await verifyAdminToken("tok")).toBeNull();
    m.findUserByToken.mockClear();
    expect(await verifyAdminToken(undefined)).toBeNull();
    expect(await verifyAdminToken("x".repeat(5000))).toBeNull();
    expect(m.findUserByToken).not.toHaveBeenCalled();
  });
});

describe("endAdminSession", () => {
  beforeEach(() => vi.resetAllMocks());
  it("revokes the token, skips a missing or oversized one, and never throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await endAdminSession("tok");
    expect(m.revokeSession).toHaveBeenCalledWith("tok");
    await endAdminSession(undefined);
    await endAdminSession("x".repeat(5000));
    expect(m.revokeSession).toHaveBeenCalledTimes(1);
    m.revokeSession.mockRejectedValue(new Error("down"));
    await expect(endAdminSession("tok")).resolves.toBeUndefined();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("tok");
  });
});
