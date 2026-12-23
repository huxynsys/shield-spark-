// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), saveAchievement: vi.fn(), deleteAchievement: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/content-admin-service", () => ({ saveAchievement: m.saveAchievement, deleteAchievement: m.deleteAchievement }));
import { DELETE, PATCH } from "./[id]/route";
import { POST } from "./route";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const ctx = { params: Promise.resolve({ id: ID }) };
const unauthorized = new Response("no", { status: 401 });
const form = (entries: Record<string, string | Blob> = { label: "Events held", sortOrder: "2" }) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};
const init = (method: string, headers: Record<string, string> = {}, body: FormData = form()) => ({
  method,
  headers: { host: "shieldspark.org", ...headers },
  body: method === "DELETE" ? undefined : body,
});
const url = "https://shieldspark.org/api/admin/achievements";
const post = (h?: Record<string, string>) => POST(new Request(url, init("POST", h)));
const patch = (h?: Record<string, string>) => PATCH(new Request(`${url}/${ID}`, init("PATCH", h)), ctx);
const del = (h?: Record<string, string>) => DELETE(new Request(`${url}/${ID}`, init("DELETE", h)), ctx);
describe("/api/admin/achievements", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    m.saveAchievement.mockResolvedValue({ status: "saved", achievement: { id: ID } });
    m.deleteAchievement.mockResolvedValue("deleted");
  });
  it("refuses a visitor and a cross-site request on every method", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await post()).toBe(unauthorized);
    expect(await patch()).toBe(unauthorized);
    expect(await del()).toBe(unauthorized);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    for (const call of [post, patch, del]) expect((await call({ origin: "https://evil.example" })).status).toBe(403);
    expect(m.saveAchievement).not.toHaveBeenCalled();
    expect(m.deleteAchievement).not.toHaveBeenCalled();
  });
  it("creates, edits and deletes, refreshing the home page", async () => {
    expect((await post()).status).toBe(201);
    expect(m.saveAchievement).toHaveBeenLastCalledWith(null, { label: "Events held", sortOrder: 2 }, { file: null, remove: false });
    expect((await patch()).status).toBe(200);
    expect(m.saveAchievement).toHaveBeenLastCalledWith(ID, { label: "Events held", sortOrder: 2 }, { file: null, remove: false });
    expect((await del()).status).toBe(200);
    expect(m.revalidatePath).toHaveBeenCalledWith("/");
  });
  it("passes the picture along, and the remove instruction when editing", async () => {
    const picture = new File([new Uint8Array([1])], "a.png", { type: "image/png" });
    await POST(new Request(url, init("POST", {}, form({ label: "Award", image: picture }))));
    expect(m.saveAchievement.mock.calls[0][2].file).toBeInstanceOf(File);
    await PATCH(new Request(`${url}/${ID}`, init("PATCH", {}, form({ label: "Award", removeImage: "true" }))), ctx);
    expect(m.saveAchievement.mock.calls[1][2]).toEqual({ file: null, remove: true });
  });
  it("refuses JSON and an oversized form before touching the service", async () => {
    const json = await POST(new Request(url, { method: "POST", headers: { host: "shieldspark.org", "content-type": "application/json" }, body: "{}" }));
    expect(json.status).toBe(415);
    expect((await post({ "content-length": String(800 * 1024) })).status).toBe(413);
    expect(m.saveAchievement).not.toHaveBeenCalled();
  });
  it("answers 400, 404 and 500", async () => {
    m.saveAchievement.mockResolvedValue({ status: "invalid", fieldErrors: { label: "Short." } });
    expect((await post()).status).toBe(400);
    m.saveAchievement.mockResolvedValue({ status: "not_found" });
    expect((await patch()).status).toBe(404);
    m.deleteAchievement.mockResolvedValue("not_found");
    expect((await del()).status).toBe(404);
    m.saveAchievement.mockRejectedValue(new Error("secret"));
    const failed = await post();
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
  });
});
