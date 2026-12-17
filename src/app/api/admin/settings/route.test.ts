// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), saveSettings: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/content-admin-service", () => ({ saveSettings: m.saveSettings }));
import { PATCH } from "./route";
const unauthorized = new Response("no", { status: 401 });
const patch = (body: unknown = { contactEmail: "a@b.co" }, headers: Record<string, string> = {}) =>
  PATCH(new Request("https://shieldspark.org/api/admin/settings", { method: "PATCH", headers: { host: "shieldspark.org", "content-type": "application/json", ...headers }, body: JSON.stringify(body) }));
describe("PATCH /api/admin/settings", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    m.saveSettings.mockResolvedValue({ status: "saved" });
  });
  it("refuses a visitor and a cross-site request", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await patch()).toBe(unauthorized);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    expect((await patch({}, { origin: "https://evil.example" })).status).toBe(403);
    expect(m.saveSettings).not.toHaveBeenCalled();
  });
  it("saves and refreshes every public page, since the footer shows these", async () => {
    expect((await patch()).status).toBe(200);
    expect(m.saveSettings).toHaveBeenCalledWith({ contactEmail: "a@b.co" });
    expect(m.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });
  it("answers 400 and 500 without leaking details", async () => {
    m.saveSettings.mockResolvedValue({ status: "invalid", fieldErrors: { linkedinUrl: "Bad." } });
    expect((await (await patch()).json()).fieldErrors.linkedinUrl).toBe("Bad.");
    m.saveSettings.mockRejectedValue(new Error("secret"));
    const failed = await patch();
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
  });
});
