import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

const { findUpcomingEvents, findEventById } = vi.hoisted(() => ({ findUpcomingEvents: vi.fn(), findEventById: vi.fn() }));
vi.mock("@/server/repositories/event-repository", () => ({ findUpcomingEvents, findEventById }));

import { InvalidInputError } from "@/server/errors";
import { encodeCursor, getEvent, listUpcomingEvents } from "./event-service";

const NOW = new Date("2099-01-01T00:00:00.000Z");

const event = (n: number): EventRecord => ({
  id: `e${n}`,
  title: `Event ${n}`,
  type: "webinar",
  startsAt: `2099-02-0${n}T10:00:00.000Z`,
  location: "Online",
  description: "A short session for beginners.",
  capacity: 50,
  registeredCount: 0,
  createdAt: "2098-12-01T00:00:00.000Z",
  createdBy: "admin",
});

describe("listUpcomingEvents", () => {
  beforeEach(() => vi.resetAllMocks());

  it("uses a page size of 6 by default and asks the repository for one extra row", async () => {
    findUpcomingEvents.mockResolvedValue([]);
    await listUpcomingEvents({}, NOW);
    expect(findUpcomingEvents).toHaveBeenCalledWith({ now: NOW, limit: 7, after: undefined });
  });

  it("returns no cursor when everything fits on one page", async () => {
    findUpcomingEvents.mockResolvedValue([event(1), event(2)]);
    const page = await listUpcomingEvents({ limit: "5" }, NOW);
    expect(page.events).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });

  it("trims the extra row and returns a cursor pointing at the last shown event", async () => {
    findUpcomingEvents.mockResolvedValue([event(1), event(2), event(3)]);
    const page = await listUpcomingEvents({ limit: "2" }, NOW);

    expect(page.events.map((e) => e.id)).toEqual(["e1", "e2"]);
    expect(page.nextCursor).toBe(encodeCursor({ startsAt: event(2).startsAt, id: "e2" }));
  });

  it("passes a valid cursor to the repository so the next page continues after it", async () => {
    findUpcomingEvents.mockResolvedValue([]);
    const cursor = encodeCursor({ startsAt: "2099-02-02T10:00:00.000Z", id: "e2" });
    await listUpcomingEvents({ limit: "2", cursor }, NOW);
    expect(findUpcomingEvents).toHaveBeenCalledWith({
      now: NOW,
      limit: 3,
      after: { startsAt: "2099-02-02T10:00:00.000Z", id: "e2" },
    });
  });

  it.each([
    ["not base64 JSON", "!!!"],
    ["JSON of the wrong shape", Buffer.from('{"a":1}').toString("base64url")],
    ["a bad date", Buffer.from('{"startsAt":"soon","id":"e1"}').toString("base64url")],
  ])("rejects a cursor that is %s without touching the database", async (_name, cursor) => {
    await expect(listUpcomingEvents({ cursor }, NOW)).rejects.toThrow(InvalidInputError);
    expect(findUpcomingEvents).not.toHaveBeenCalled();
  });

  it.each([{ limit: "0" }, { limit: "500" }, { limit: "x" }])("rejects bad query %j", async (query) => {
    await expect(listUpcomingEvents(query, NOW)).rejects.toThrow(InvalidInputError);
    expect(findUpcomingEvents).not.toHaveBeenCalled();
  });
});

describe("getEvent", () => {
  beforeEach(() => vi.resetAllMocks());

  it("returns the event when it exists", async () => {
    findEventById.mockResolvedValue(event(1));
    expect(await getEvent("e1")).toEqual(event(1));
    expect(findEventById).toHaveBeenCalledWith("e1");
  });

  it("returns null when it does not exist", async () => {
    findEventById.mockResolvedValue(null);
    expect(await getEvent("missing")).toBeNull();
  });

  it.each(["a/b", "../secret", "", "x".repeat(200)])("returns null for the malformed ID %j without a lookup", async (id) => {
    expect(await getEvent(id)).toBeNull();
    expect(findEventById).not.toHaveBeenCalled();
  });
});
