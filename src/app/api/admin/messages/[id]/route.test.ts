// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), markMessage: vi.fn() }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/inbox-service", async () => {
  const actual = await vi.importActual<typeof import("@/server/services/inbox-service")>("@/server/services/inbox-service");
  return { ...actual, markMessage: m.markMessage };
});
vi.mock("@/server/repositories/message-repository", () => ({}));
import { PATCH } from "./route";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const unauthorized = new Response("no", { status: 401 });
const call = (body: unknown, headers: Record<string, string> = {}) =>
  PATCH(
    new Request(`https://shieldspark.org/api/admin/messages/${ID}`, {
      method: "PATCH",
      headers: { host: "shieldspark.org", "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ID }) },
  );
describe("PATCH /api/admin/messages/[id]", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    m.markMessage.mockResolvedValue("updated");
  });
  it("refuses a visitor and a cross-site request without touching the database", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await call({ read: true })).toBe(unauthorized);
    expect((await call({ read: true }, { origin: "https://evil.example" })).status).toBe(403);
    expect(m.markMessage).not.toHaveBeenCalled();
  });
  it("marks the message and echoes the new state", async () => {
    const response = await call({ read: false });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "updated", read: false });
    expect(m.markMessage).toHaveBeenCalledWith(ID, false);
  });
  it("rejects a bad body with 400 and bad JSON with 400", async () => {
    expect((await call({ read: "yes" })).status).toBe(400);
    expect((await call({ read: true, role: "admin" })).status).toBe(400);
    expect((await call("{not json")).status).toBe(400);
    expect(m.markMessage).not.toHaveBeenCalled();
  });
  it("answers 404 for an unknown message and 500 without details on failure", async () => {
    m.markMessage.mockResolvedValue("not_found");
    expect((await call({ read: true })).status).toBe(404);
    m.markMessage.mockRejectedValue(new Error("secret detail"));
    const failed = await call({ read: true });
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
  });
});
