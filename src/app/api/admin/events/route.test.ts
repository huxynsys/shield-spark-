// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), createEvent: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/event-admin-service", () => ({ createEvent: m.createEvent }));
import { POST } from "./route";
const unauthorized = new Response("no", { status: 401 });
function call(form: FormData | string, headers: Record<string, string> = {}) {
  const body = form;
  return POST(new Request("https://shieldspark.org/api/admin/events", { method: "POST", headers: { host: "shieldspark.org", ...headers }, body }));
}
const form = (entries: Record<string, string | Blob> = { title: "T", capacity: "40" }) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};
describe("POST /api/admin/events", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "admin-1", email: "a@mail.com" } });
    m.createEvent.mockResolvedValue({ status: "created", event: { id: "e1" } });
  });
  it("refuses a visitor without touching the body or the database", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await call(form())).toBe(unauthorized);
    expect(m.createEvent).not.toHaveBeenCalled();
  });
  it("refuses a cross-site request before checking the session", async () => {
    const response = await call(form(), { origin: "https://evil.example" });
    expect(response.status).toBe(403);
    expect(m.requireAdmin).not.toHaveBeenCalled();
  });
  it("refuses anything but a multipart form", async () => {
    const response = await POST(new Request("https://shieldspark.org/api/admin/events", { method: "POST", headers: { host: "shieldspark.org", "content-type": "application/json" }, body: "{}" }));
    expect(response.status).toBe(415);
  });
  it("refuses an oversized request from its declared length", async () => {
    expect((await call(form(), { "content-length": String(800 * 1024) })).status).toBe(413);
    expect(m.createEvent).not.toHaveBeenCalled();
  });
  it("creates the event, passes numbers as numbers and the admin id, and refreshes the public pages", async () => {
    const response = await call(form({ title: "T", capacity: "40", speaker: "" }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ status: "created", event: { id: "e1" } });
    expect(m.createEvent).toHaveBeenCalledWith({ title: "T", capacity: 40, speaker: "" }, null, "admin-1");
    expect(m.revalidatePath).toHaveBeenCalledWith("/events");
  });
  it("turns the checkbox texts into booleans", async () => {
    await call(form({ title: "T", collectCnic: "true", isCollaborative: "false" }));
    await call(form({ title: "T", collectCnic: "false", isCollaborative: "true" }));
    expect(m.createEvent.mock.calls.map(([fields]) => [fields.collectCnic, fields.isCollaborative])).toEqual([[true, false], [false, true]]);
  });
  it("passes a banner file along, and treats an empty file field as no banner", async () => {
    await call(form({ title: "T", banner: new File([new Uint8Array([1])], "b.png", { type: "image/png" }) }));
    expect(m.createEvent.mock.calls[0][1]).toBeInstanceOf(File);
    await call(form({ title: "T", banner: new File([], "", { type: "application/octet-stream" }) }));
    expect(m.createEvent.mock.calls[1][1]).toBeNull();
  });
  it("refuses a file in any other field and a repeated field", async () => {
    expect((await call(form({ title: "T", logo: new File([new Uint8Array([1])], "x.png") }))).status).toBe(400);
    const twice = form();
    twice.append("title", "again");
    expect((await call(twice)).status).toBe(400);
    expect(m.createEvent).not.toHaveBeenCalled();
  });
  it("returns field errors with 400", async () => {
    m.createEvent.mockResolvedValue({ status: "invalid", fieldErrors: { banner: "The banner must be 700 KB or smaller." } });
    const response = await call(form());
    expect(response.status).toBe(400);
    expect((await response.json()).fieldErrors.banner).toMatch(/700 KB/);
    expect(m.revalidatePath).not.toHaveBeenCalled();
  });
  it("answers 500 with no details and logs nothing private when saving fails", async () => {
    m.createEvent.mockRejectedValue(new Error("secret db detail"));
    const response = await call(form());
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toMatch(/secret/);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/secret/);
  });
});
