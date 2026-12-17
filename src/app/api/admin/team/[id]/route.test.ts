// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), saveTeamMember: vi.fn(), deleteTeamMember: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/team-admin-service", () => ({ saveTeamMember: m.saveTeamMember, deleteTeamMember: m.deleteTeamMember }));
import { DELETE, PATCH } from "./route";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const ctx = { params: Promise.resolve({ id: ID }) };
const unauthorized = new Response("no", { status: 401 });
const form = (entries: Record<string, string> = { name: "Asha Khan", removePhoto: "true" }) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};
const url = `https://shieldspark.org/api/admin/team/${ID}`;
const patch = (body: FormData, headers: Record<string, string> = {}) => PATCH(new Request(url, { method: "PATCH", headers: { host: "shieldspark.org", ...headers }, body }), ctx);
const del = (headers: Record<string, string> = {}) => DELETE(new Request(url, { method: "DELETE", headers: { host: "shieldspark.org", ...headers } }), ctx);
describe("/api/admin/team/[id]", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    m.saveTeamMember.mockResolvedValue({ status: "saved", member: { id: ID } });
    m.deleteTeamMember.mockResolvedValue("deleted");
  });
  it("refuses a visitor and a cross-site request", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await patch(form())).toBe(unauthorized);
    expect(await del()).toBe(unauthorized);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    expect((await patch(form(), { origin: "https://evil.example" })).status).toBe(403);
    expect((await del({ origin: "https://evil.example" })).status).toBe(403);
    expect(m.saveTeamMember).not.toHaveBeenCalled();
    expect(m.deleteTeamMember).not.toHaveBeenCalled();
  });
  it("updates with the photo instruction and refreshes the team page", async () => {
    expect((await patch(form())).status).toBe(200);
    expect(m.saveTeamMember).toHaveBeenCalledWith(ID, { name: "Asha Khan" }, { file: null, remove: true });
    expect(m.revalidatePath).toHaveBeenCalledWith("/team");
  });
  it("answers 404, 400 and 500 on update without leaking details", async () => {
    m.saveTeamMember.mockResolvedValue({ status: "not_found" });
    expect((await patch(form())).status).toBe(404);
    m.saveTeamMember.mockResolvedValue({ status: "invalid", fieldErrors: { role: "Required." } });
    expect((await patch(form())).status).toBe(400);
    m.saveTeamMember.mockRejectedValue(new Error("secret"));
    const failed = await patch(form());
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
  });
  it("deletes, and answers 404 and 500", async () => {
    expect(await (await del()).json()).toEqual({ status: "deleted" });
    expect(m.revalidatePath).toHaveBeenCalledWith("/team");
    m.deleteTeamMember.mockResolvedValue("not_found");
    expect((await del()).status).toBe(404);
    m.deleteTeamMember.mockRejectedValue(new Error("secret"));
    expect((await del()).status).toBe(500);
  });
});
