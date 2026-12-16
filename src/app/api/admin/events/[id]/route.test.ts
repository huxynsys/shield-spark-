// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), updateEvent: vi.fn(), deleteEvent: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/event-admin-service", () => ({ updateEvent: m.updateEvent, deleteEvent: m.deleteEvent }));
import { DELETE, PATCH } from "./route";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const ctx = { params: Promise.resolve({ id: ID }) };
const unauthorized = new Response("no", { status: 401 });
const form = (entries: Record<string, string | Blob> = { title: "T", capacity: "40" }) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};
const patch = (body: FormData, headers: Record<string, string> = {}) =>
  PATCH(new Request(`https://shieldspark.org/api/admin/events/${ID}`, { method: "PATCH", headers: { host: "shieldspark.org", ...headers }, body }), ctx);
const del = (headers: Record<string, string> = {}) =>
  DELETE(new Request(`https://shieldspark.org/api/admin/events/${ID}`, { method: "DELETE", headers: { host: "shieldspark.org", ...headers } }), ctx);
describe("/api/admin/events/[id]", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "admin-1", email: "a@mail.com" } });
    m.updateEvent.mockResolvedValue({ status: "updated", event: { id: ID } });
    m.deleteEvent.mockResolvedValue("deleted");
  });
  describe("PATCH", () => {
    it("refuses a visitor and a cross-site request without touching the database", async () => {
      m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
      expect(await patch(form())).toBe(unauthorized);
      expect((await patch(form(), { origin: "https://evil.example" })).status).toBe(403);
      expect(m.updateEvent).not.toHaveBeenCalled();
    });
    it("updates, passes the banner choices on, and refreshes the public pages including this event", async () => {
      const response = await patch(form({ title: "T", capacity: "40", removeBanner: "true" }));
      expect(response.status).toBe(200);
      expect(m.updateEvent).toHaveBeenCalledWith(ID, { title: "T", capacity: 40 }, { file: null, remove: true });
      expect(m.revalidatePath).toHaveBeenCalledWith(`/events/${ID}`);
      expect(m.revalidatePath).toHaveBeenCalledWith("/events");
    });
    it("answers 404, 400 and 500 without refreshing anything", async () => {
      m.updateEvent.mockResolvedValue({ status: "not_found" });
      expect((await patch(form())).status).toBe(404);
      m.updateEvent.mockResolvedValue({ status: "invalid", fieldErrors: { capacity: "Too low." } });
      const invalid = await patch(form());
      expect(invalid.status).toBe(400);
      expect((await invalid.json()).fieldErrors.capacity).toBe("Too low.");
      m.updateEvent.mockRejectedValue(new Error("secret db detail"));
      const failed = await patch(form());
      expect(failed.status).toBe(500);
      expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
      expect(m.revalidatePath).not.toHaveBeenCalled();
    });
  });
  describe("DELETE", () => {
    it("refuses a visitor and a cross-site request", async () => {
      m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
      expect(await del()).toBe(unauthorized);
      m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
      expect((await del({ origin: "https://evil.example" })).status).toBe(403);
      expect(m.deleteEvent).not.toHaveBeenCalled();
    });
    it("deletes and refreshes the public pages", async () => {
      const response = await del();
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ status: "deleted" });
      expect(m.deleteEvent).toHaveBeenCalledWith(ID);
      expect(m.revalidatePath).toHaveBeenCalledWith("/");
    });
    it("answers 404 for an unknown event and 500 without details on failure", async () => {
      m.deleteEvent.mockResolvedValue("not_found");
      expect((await del()).status).toBe(404);
      m.deleteEvent.mockRejectedValue(new Error("secret"));
      const failed = await del();
      expect(failed.status).toBe(500);
      expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
    });
  });
});
