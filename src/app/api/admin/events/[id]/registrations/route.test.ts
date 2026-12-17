// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdmin: vi.fn(), exportRegistrationsCsv: vi.fn() }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("@/server/services/registration-admin-service", () => ({ exportRegistrationsCsv: m.exportRegistrationsCsv }));
import { GET } from "./route";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const call = () => GET(new Request(`https://shieldspark.org/api/admin/events/${ID}/registrations`), { params: Promise.resolve({ id: ID }) });
const unauthorized = new Response("no", { status: 401 });
describe("GET /api/admin/events/[id]/registrations", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.requireAdmin.mockResolvedValue({ ok: true, admin: { id: "a", email: "a@mail.com" } });
    m.exportRegistrationsCsv.mockResolvedValue({ filename: `registrations-${ID}.csv`, csv: "\uFEFFName\r\n" });
  });
  it("refuses a visitor without reading any data", async () => {
    m.requireAdmin.mockResolvedValue({ ok: false, response: unauthorized });
    expect(await call()).toBe(unauthorized);
    expect(m.exportRegistrationsCsv).not.toHaveBeenCalled();
  });
  it("sends the CSV as a download that is never cached or sniffed", async () => {
    const response = await call();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe(`attachment; filename="registrations-${ID}.csv"`);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes)).toBe("\uFEFFName\r\n");
  });
  it("answers 404 for an unknown event and 500 without details on failure", async () => {
    m.exportRegistrationsCsv.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
    m.exportRegistrationsCsv.mockRejectedValue(new Error("secret detail"));
    const failed = await call();
    expect(failed.status).toBe(500);
    expect(JSON.stringify(await failed.json())).not.toMatch(/secret/);
  });
});
