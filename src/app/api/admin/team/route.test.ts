// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), saveTeamMember: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/team-admin-service", () => ({ saveTeamMember: m.saveTeamMember }));
import { POST } from "./route";
const unauthorized = new Response("no", { status: 401 });
const form = (entries: Record<string, string | Blob> = { name: "Asha Khan", sortOrder: "3", published: "false" }) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};
const post = (body: FormData, headers: Record<string, string> = {}) =>
  POST(new Request("https://shieldspark.org/api/admin/team", { method: "POST", headers: { host: "shieldspark.org", ...headers }, body }));
describe("POST /api/admin/team", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    m.saveTeamMember.mockResolvedValue({ status: "saved", member: { id: "t1" } });
  });
  it("refuses a visitor and a cross-site request", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await post(form())).toBe(unauthorized);
    expect((await post(form(), { origin: "https://evil.example" })).status).toBe(403);
    expect(m.saveTeamMember).not.toHaveBeenCalled();
  });
  it("creates, converts number and boolean fields, and refreshes the team page", async () => {
    const response = await post(form());
    expect(response.status).toBe(201);
    expect(m.saveTeamMember).toHaveBeenCalledWith(null, { name: "Asha Khan", sortOrder: 3, published: false }, { file: null, remove: false });
    expect(m.revalidatePath).toHaveBeenCalledWith("/team");
  });
  it("rejects a repeated field and a non-form body", async () => {
    const dup = form();
    dup.append("name", "Again");
    expect((await post(dup)).status).toBe(400);
    const json = await POST(new Request("https://shieldspark.org/api/admin/team", { method: "POST", headers: { host: "shieldspark.org", "content-type": "application/json" }, body: "{}" }));
    expect(json.status).toBe(415);
  });
  it("answers 400 and 500 without refreshing or leaking details", async () => {
    m.saveTeamMember.mockResolvedValue({ status: "invalid", fieldErrors: { name: "Too short." } });
    const invalid = await post(form());
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).fieldErrors.name).toBe("Too short.");
    m.saveTeamMember.mockRejectedValue(new Error("secret"));
    const failed = await post(form());
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
    expect(m.revalidatePath).not.toHaveBeenCalled();
  });
});
