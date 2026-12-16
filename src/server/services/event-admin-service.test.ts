import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ findAllEvents: vi.fn(), insertEvent: vi.fn(), storeBannerObject: vi.fn(), removeBannerObject: vi.fn() }));
vi.mock("@/server/repositories/event-admin-repository", () => ({ insertEvent: m.insertEvent, findAllEvents: m.findAllEvents }));
vi.mock("@/server/repositories/banner-repository", () => ({ storeBannerObject: m.storeBannerObject, removeBannerObject: m.removeBannerObject }));
import { createEvent, listEventsForAdmin } from "./event-admin-service";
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
    expect(m.removeBannerObject).toHaveBeenCalledWith(expect.stringMatching(/\.png$/));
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
