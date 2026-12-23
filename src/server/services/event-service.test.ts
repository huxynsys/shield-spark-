import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

const { findUpcomingEvents, findPastEvents, findEventById } = vi.hoisted(() => ({
  findUpcomingEvents: vi.fn(),
  findPastEvents: vi.fn(),
  findEventById: vi.fn(),
}));
vi.mock("@/server/repositories/event-repository", () => ({ findUpcomingEvents, findPastEvents, findEventById }));

import { InvalidInputError } from "@/server/errors";
import { encodeCursor, getEvent, listPastEvents, listUpcomingEvents } from "./event-service";

const NOW = new Date("2099-01-01T00:00:00.000Z");
const id = (n: number) => `3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b3${n}`;

const event = (n: number): EventRecord => ({
  id: id(n),
  title: `Event ${n}`,
  category: "webinar",
  description: "A short session for beginners.",
  startsAt: `2099-02-0${n}T10:00:00.000Z`,
  platform: "Online",
  speaker: null,
  bannerUrl: null,
  registrationDeadline: `2099-02-0${n}T08:00:00.000Z`,
  capacity: 50,
  registeredCount: 0,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2098-12-01T00:00:00.000Z",
});

describe.each([
  ["listUpcomingEvents", listUpcomingEvents, findUpcomingEvents, findPastEvents],
  ["listPastEvents", listPastEvents, findPastEvents, findUpcomingEvents],
])("%s", (_name, list, finder, otherFinder) => {
  beforeEach(() => vi.resetAllMocks());

  it("uses a page size of 6 by default, asks for one extra row, and calls only its own finder", async () => {
    finder.mockResolvedValue([]);
    await list({}, NOW);
    expect(finder).toHaveBeenCalledWith({ now: NOW, limit: 7, after: undefined });
    expect(otherFinder).not.toHaveBeenCalled();
  });

  it("returns no cursor when everything fits on one page", async () => {
    finder.mockResolvedValue([event(1), event(2)]);
    const page = await list({ limit: "5" }, NOW);
    expect(page.events).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });

  it("trims the extra row and returns a cursor pointing at the last shown event", async () => {
    finder.mockResolvedValue([event(1), event(2), event(3)]);
    const page = await list({ limit: "2" }, NOW);

    expect(page.events.map((e) => e.id)).toEqual([id(1), id(2)]);
    expect(page.nextCursor).toBe(encodeCursor({ startsAt: event(2).startsAt, id: id(2) }));
  });

  it("passes a valid cursor to the repository so the next page continues after it", async () => {
    finder.mockResolvedValue([]);
    const cursor = encodeCursor({ startsAt: "2099-02-02T10:00:00.000Z", id: id(2) });
    await list({ limit: "2", cursor }, NOW);
    expect(finder).toHaveBeenCalledWith({
      now: NOW,
      limit: 3,
      after: { startsAt: "2099-02-02T10:00:00.000Z", id: id(2) },
    });
  });

  it.each([
    ["not base64 JSON", "!!!"],
    ["JSON of the wrong shape", Buffer.from('{"a":1}').toString("base64url")],
    ["a bad date", Buffer.from(`{"startsAt":"soon","id":"${id(1)}"}`).toString("base64url")],
    ["a date with an offset", Buffer.from(`{"startsAt":"2099-01-01T00:00:00+05:30","id":"${id(1)}"}`).toString("base64url")],
    ["an ID that is not a UUID", Buffer.from('{"startsAt":"2099-01-01T00:00:00.000Z","id":"1,or(id.neq.0)"}').toString("base64url")],
  ])("rejects a cursor that is %s without touching the database", async (_why, cursor) => {
    await expect(list({ cursor }, NOW)).rejects.toThrow(InvalidInputError);
    expect(finder).not.toHaveBeenCalled();
  });

  it.each([{ limit: "0" }, { limit: "500" }, { limit: "x" }])("rejects bad query %j", async (query) => {
    await expect(list(query, NOW)).rejects.toThrow(InvalidInputError);
    expect(finder).not.toHaveBeenCalled();
  });
});

describe("getEvent", () => {
  beforeEach(() => vi.resetAllMocks());

  it("returns the event when it exists", async () => {
    findEventById.mockResolvedValue(event(1));
    expect(await getEvent(id(1))).toEqual(event(1));
    expect(findEventById).toHaveBeenCalledWith(id(1));
  });

  it("returns null when it does not exist", async () => {
    findEventById.mockResolvedValue(null);
    expect(await getEvent(id(2))).toBeNull();
  });

  it.each(["a/b", "../secret", "", "x".repeat(200), "123", `${id(1)}/x`])(
    "returns null for the malformed ID %j without a lookup",
    async (bad) => {
      expect(await getEvent(bad)).toBeNull();
      expect(findEventById).not.toHaveBeenCalled();
    },
  );
});

describe.each([
  ["listUpcomingEvents", listUpcomingEvents, findUpcomingEvents],
  ["listPastEvents", listPastEvents, findPastEvents],
])("%s with a category", (_name, list, finder) => {
  beforeEach(() => {
    vi.resetAllMocks();
    finder.mockResolvedValue([]);
  });

  it.each(["webinar", "ctf", "workshop"])("passes %s to its finder", async (category) => {
    await list({ category }, NOW);
    expect(finder).toHaveBeenCalledWith(expect.objectContaining({ category }));
  });

  it("passes no category when none is given, so every category is listed", async () => {
    await list({}, NOW);
    expect(finder.mock.calls[0][0].category).toBeUndefined();
  });

  it.each(["party", "", "CTF", "ctf,workshop"])("rejects the category %j without touching the database", async (category) => {
    await expect(list({ category }, NOW)).rejects.toThrow(InvalidInputError);
    expect(finder).not.toHaveBeenCalled();
  });
});
