import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ findEventById: vi.fn(), updateEventRow: vi.fn(), deleteEventRow: vi.fn(), findAllEvents: vi.fn(), insertEvent: vi.fn(), storeBannerObject: vi.fn(), removeBannerObject: vi.fn() }));
vi.mock("@/server/repositories/event-admin-repository", () => ({ insertEvent: m.insertEvent, findAllEvents: m.findAllEvents, updateEventRow: m.updateEventRow, deleteEventRow: m.deleteEventRow }));
vi.mock("@/server/repositories/event-repository", () => ({ findEventById: m.findEventById }));
vi.mock("@/server/repositories/banner-repository", () => ({ storeBannerObject: m.storeBannerObject, removeBannerObject: m.removeBannerObject }));
import { createEvent, deleteEvent, listEventsForAdmin, updateEvent } from "./event-admin-service";
const day = 86_400_000;
const fields = () => ({
  title: "Intro to CTF",
  category: "ctf",
  description: "Guided beginner challenges.",
  startsAt: new Date(Date.now() + 7 * day).toISOString(),
  platform: "Google Meet",
  registrationDeadline: new Date(Date.now() + 5 * day).toISOString(),
  capacity: 40,
});
const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])], "b.png", { type: "image/png" });
describe("createEvent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.insertEvent.mockResolvedValue({ id: "e1" });
    m.storeBannerObject.mockImplementation(async (path: string) => ({ url: `https://s/${path}`, path }));
  });
  it("creates an event without a banner", async () => {
    expect(await createEvent(fields(), null, "admin-1")).toEqual({ status: "created", event: { id: "e1" } });
    expect(m.insertEvent).toHaveBeenCalledWith(expect.anything(), null, "admin-1");
    expect(m.storeBannerObject).not.toHaveBeenCalled();
  });
  it("stores the banner and saves its URL on the event", async () => {
    await createEvent(fields(), png(), "admin-1");
    const url = m.insertEvent.mock.calls[0][1] as string;
    expect(url).toMatch(/^https:\/\/s\/[0-9a-f-]{36}\.png$/);
  });
  it("stores nothing when the fields are invalid, and reports every problem together", async () => {
    const result = await createEvent({ ...fields(), title: "x" }, new File([new Uint8Array([1, 2, 3])], "a.png", { type: "image/png" }), "a");
    expect(result).toMatchObject({ status: "invalid", fieldErrors: { title: expect.any(String), banner: expect.any(String) } });
    expect(m.storeBannerObject).not.toHaveBeenCalled();
    expect(m.insertEvent).not.toHaveBeenCalled();
  });
  it("rejects fields the server controls", async () => {
    const result = await createEvent({ ...fields(), registeredCount: 99, createdBy: "x" }, null, "a");
    expect(result.status).toBe("invalid");
  });
  it("removes the stored banner when the event cannot be saved, and rethrows", async () => {
    m.insertEvent.mockRejectedValue(new Error("db"));
    await expect(createEvent(fields(), png(), "a")).rejects.toThrow("db");
    expect(m.removeBannerObject).toHaveBeenCalledWith(expect.stringMatching(/\.png$/), "event-banners");
  });
});
describe("listEventsForAdmin", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.findAllEvents.mockResolvedValue({ events: [], total: 45 });
  });
  it("reads 20 events per page and reports the page count", async () => {
    expect(await listEventsForAdmin("2")).toEqual({ events: [], page: 2, pageCount: 3 });
    expect(m.findAllEvents).toHaveBeenCalledWith(20, 20);
  });
  it.each([undefined, "", "0", "-3", "1.5", "abc", "99999999"])("treats %j as page 1", async (input) => {
    expect((await listEventsForAdmin(input)).page).toBe(1);
    expect(m.findAllEvents).toHaveBeenCalledWith(20, 0);
  });
  it("reports one page for an empty list", async () => {
    m.findAllEvents.mockResolvedValue({ events: [], total: 0 });
    expect((await listEventsForAdmin(undefined)).pageCount).toBe(1);
  });
});
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const OLD = "11111111-2222-4333-8444-555555555555.png";
const ownUrl = (name: string) => `https://demo.supabase.co/storage/v1/object/public/event-banners/${name}`;
describe("updateEvent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    m.findEventById.mockResolvedValue({ id: ID, registeredCount: 10, bannerUrl: ownUrl(OLD) });
    m.updateEventRow.mockImplementation(async (_id: string, _i: unknown, bannerUrl: string | null) => ({ id: ID, bannerUrl }));
    m.storeBannerObject.mockImplementation(async (path: string) => ({ url: ownUrl(path), path }));
  });
  const past = () => ({ ...fields(), startsAt: new Date(Date.now() - 5 * day).toISOString(), registrationDeadline: new Date(Date.now() - 7 * day).toISOString() });
  it("returns not_found for a malformed or unknown ID without reading anything else", async () => {
    expect(await updateEvent("nope", fields(), { file: null, remove: false })).toEqual({ status: "not_found" });
    m.findEventById.mockResolvedValue(null);
    expect(await updateEvent(ID, fields(), { file: null, remove: false })).toEqual({ status: "not_found" });
    expect(m.updateEventRow).not.toHaveBeenCalled();
  });
  it("lets a past event be corrected and keeps its banner and file when nothing about the banner changed", async () => {
    const result = await updateEvent(ID, past(), { file: null, remove: false });
    expect(result.status).toBe("updated");
    expect(m.updateEventRow).toHaveBeenCalledWith(ID, expect.anything(), ownUrl(OLD));
    expect(m.removeBannerObject).not.toHaveBeenCalled();
  });
  it("refuses a capacity below the people already registered", async () => {
    const result = await updateEvent(ID, { ...fields(), capacity: 5 }, { file: null, remove: false });
    expect(result).toMatchObject({ status: "invalid", fieldErrors: { capacity: expect.stringContaining("10 people already registered") } });
    expect(m.updateEventRow).not.toHaveBeenCalled();
  });
  it("turns an event into a collaborative one without a capacity check, saving no capacity", async () => {
    m.updateEventRow.mockResolvedValue({ id: ID, bannerUrl: null });
    const partner = { isCollaborative: true, partnerName: "Cyber Club", registrationUrl: "https://forms.example.com/x", capacity: "" };
    const result = await updateEvent(ID, { ...fields(), ...partner }, { file: null, remove: false });
    expect(result.status).toBe("updated");
    expect(m.updateEventRow.mock.calls[0][1]).toMatchObject({ isCollaborative: true, partnerName: "Cyber Club", capacity: null });
  });
  it("stores a new banner, saves its URL, then deletes the old file", async () => {
    await updateEvent(ID, fields(), { file: png(), remove: false });
    const url = m.updateEventRow.mock.calls[0][2] as string;
    expect(url).toMatch(/event-banners\/[0-9a-f-]{36}\.png$/);
    expect(m.removeBannerObject).toHaveBeenCalledWith(OLD, "event-banners");
  });
  it("clears the banner and deletes the old file when asked to remove it", async () => {
    await updateEvent(ID, fields(), { file: null, remove: true });
    expect(m.updateEventRow).toHaveBeenCalledWith(ID, expect.anything(), null);
    expect(m.removeBannerObject).toHaveBeenCalledWith(OLD, "event-banners");
  });
  it("never deletes a file it did not store (a pasted link or another site)", async () => {
    m.findEventById.mockResolvedValue({ id: ID, registeredCount: 0, bannerUrl: "https://example.com/banner.png" });
    await updateEvent(ID, fields(), { file: null, remove: true });
    m.findEventById.mockResolvedValue({ id: ID, registeredCount: 0, bannerUrl: ownUrl("not-ours.png") });
    await updateEvent(ID, fields(), { file: null, remove: true });
    expect(m.removeBannerObject).not.toHaveBeenCalled();
  });
  it("removes the new file again and keeps the old one when saving fails", async () => {
    m.updateEventRow.mockRejectedValue(new Error("db"));
    await expect(updateEvent(ID, fields(), { file: png(), remove: false })).rejects.toThrow("db");
    expect(m.removeBannerObject).toHaveBeenCalledTimes(1);
    expect(m.removeBannerObject).not.toHaveBeenCalledWith(OLD, "event-banners");
  });
  it("stores nothing when the fields or the banner are invalid", async () => {
    const result = await updateEvent(ID, { ...fields(), title: "x" }, { file: new File([new Uint8Array([1])], "a.png"), remove: false });
    expect(result).toMatchObject({ status: "invalid", fieldErrors: { title: expect.any(String), banner: expect.any(String) } });
    expect(m.storeBannerObject).not.toHaveBeenCalled();
  });
});
describe("deleteEvent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    m.findEventById.mockResolvedValue({ id: ID, bannerUrl: ownUrl(OLD) });
    m.deleteEventRow.mockResolvedValue(true);
  });
  it("deletes the event, then its stored banner", async () => {
    expect(await deleteEvent(ID)).toBe("deleted");
    expect(m.deleteEventRow).toHaveBeenCalledWith(ID);
    expect(m.removeBannerObject).toHaveBeenCalledWith(OLD, "event-banners");
  });
  it("returns not_found for a bad ID, a missing event, or a row that was already gone", async () => {
    expect(await deleteEvent("nope")).toBe("not_found");
    m.findEventById.mockResolvedValue(null);
    expect(await deleteEvent(ID)).toBe("not_found");
    m.findEventById.mockResolvedValue({ id: ID, bannerUrl: null });
    m.deleteEventRow.mockResolvedValue(false);
    expect(await deleteEvent(ID)).toBe("not_found");
    expect(m.removeBannerObject).not.toHaveBeenCalled();
  });
});
