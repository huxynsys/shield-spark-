import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ insert: vi.fn(), select: vi.fn(), single: vi.fn(), update: vi.fn(), remove: vi.fn(), list: vi.fn(), order: vi.fn(), range: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from: () => ({ insert: m.insert, select: m.list, update: m.update, delete: m.remove }) }) }));
import { countUpcomingEvents, deleteEventRow, findAllEvents, insertEvent, updateEventRow } from "./event-admin-repository";
const input = {
  title: "Intro to CTF",
  category: "ctf" as const,
  description: "Guided beginner challenges.",
  startsAt: "2099-01-01T10:00:00Z",
  platform: "Google Meet",
  registrationDeadline: "2098-12-30T10:00:00Z",
  capacity: 40,
  collectCnic: true,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
};
const row = { id: "i", title: "Intro to CTF", category: "ctf", description: "d", starts_at: "2099-01-01T10:00:00Z", platform: "p", speaker: null, banner_url: null, registration_deadline: "2098-12-30T10:00:00Z", capacity: 40, registered_count: 0, collect_cnic: false, is_collaborative: false, partner_name: null, registration_url: null, created_at: "2024-01-01T00:00:00Z" };
describe("insertEvent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.insert.mockReturnValue({ select: m.select });
    m.select.mockReturnValue({ single: m.single });
  });
  it("maps fields to columns, records the admin, and returns the public record", async () => {
    m.single.mockResolvedValue({ data: row, error: null });
    const event = await insertEvent(input, "https://b/x.png", "admin-1");
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ starts_at: input.startsAt, banner_url: "https://b/x.png", speaker: null, collect_cnic: true, created_by: "admin-1" }));
    expect(event).toMatchObject({ id: "i", capacity: 40, registeredCount: 0 });
  });
  it("throws a generic error when the database refuses", async () => {
    m.single.mockResolvedValue({ data: null, error: { message: "secret detail" } });
    await expect(insertEvent(input, null, "a")).rejects.toThrow("Could not create the event.");
  });
});
describe("findAllEvents", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    const chain = { order: m.order, range: m.range };
    m.list.mockReturnValue(chain);
    m.order.mockReturnValue(chain);
  });
  it("reads one page, newest first, and returns the total", async () => {
    m.range.mockResolvedValue({ data: [row], count: 41, error: null });
    const result = await findAllEvents(20, 20);
    expect(m.list).toHaveBeenCalledWith(expect.any(String), { count: "exact" });
    expect(m.order).toHaveBeenCalledWith("starts_at", { ascending: false });
    expect(m.range).toHaveBeenCalledWith(20, 39);
    expect(result.total).toBe(41);
    expect(result.events[0]).toMatchObject({ id: "i", registeredCount: 0 });
  });
  it("throws a generic error when the database refuses", async () => {
    m.range.mockResolvedValue({ data: null, count: null, error: { message: "secret detail" } });
    await expect(findAllEvents(20, 0)).rejects.toThrow("Could not load events.");
  });
});
describe("updateEventRow and deleteEventRow", () => {
  const eq = vi.fn();
  beforeEach(() => {
    vi.resetAllMocks();
    m.update.mockReturnValue({ eq });
    m.remove.mockReturnValue({ eq });
  });
  it("updates by ID without touching created_by or the registered count", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: row, error: null });
    eq.mockReturnValue({ select: () => ({ maybeSingle }) });
    const event = await updateEventRow("i", input, null);
    expect(eq).toHaveBeenCalledWith("id", "i");
    const columns = Object.keys(m.update.mock.calls[0][0]);
    expect(columns).not.toContain("created_by");
    expect(columns).not.toContain("registered_count");
    expect(event).toMatchObject({ id: "i" });
  });
  it("returns null when no row matches and throws a generic error on failure", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    eq.mockReturnValue({ select: () => ({ maybeSingle }) });
    expect(await updateEventRow("i", input, null)).toBeNull();
    maybeSingle.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(updateEventRow("i", input, null)).rejects.toThrow("Could not update the event.");
  });
  it("deletes by ID and says whether a row was removed", async () => {
    const select = vi.fn().mockResolvedValue({ data: [{ id: "i" }], error: null });
    eq.mockReturnValue({ select });
    expect(await deleteEventRow("i")).toBe(true);
    select.mockResolvedValue({ data: [], error: null });
    expect(await deleteEventRow("i")).toBe(false);
    select.mockResolvedValue({ data: null, error: { message: "secret" } });
    await expect(deleteEventRow("i")).rejects.toThrow("Could not delete the event.");
  });
});
describe("countUpcomingEvents", () => {
  const gte = vi.fn();
  beforeEach(() => {
    vi.resetAllMocks();
    m.list.mockReturnValue({ gte });
  });
  it("counts events that start now or later, without reading rows", async () => {
    gte.mockResolvedValue({ count: 3, error: null });
    expect(await countUpcomingEvents(new Date("2099-01-01T00:00:00Z"))).toBe(3);
    expect(m.list).toHaveBeenCalledWith("id", { count: "exact", head: true });
    expect(gte).toHaveBeenCalledWith("starts_at", "2099-01-01T00:00:00.000Z");
  });
  it("throws a generic error when counting fails", async () => {
    gte.mockResolvedValue({ count: null, error: { message: "secret detail" } });
    await expect(countUpcomingEvents(new Date())).rejects.toThrow("Could not count events.");
  });
});
