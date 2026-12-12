import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: Array<[string, ...unknown[]]> = [];
let docs: Array<{ id: string; data: () => unknown }> = [];
let single: { exists: boolean; id: string; data: () => unknown } = { exists: false, id: "", data: () => undefined };

const query: Record<string, unknown> = {};
for (const name of ["where", "orderBy", "startAfter", "limit"]) {
  query[name] = (...args: unknown[]) => {
    calls.push([name, ...args]);
    return query;
  };
}
query.get = async () => ({ docs });

const collection = vi.fn((name: string) => ({ ...query, doc: (id: string) => ({ get: async () => (calls.push(["doc", name, id]), single) }) }));

vi.mock("@/server/firebase/admin", () => ({ getAdminDb: () => ({ collection }) }));
vi.mock("firebase-admin/firestore", () => ({
  Timestamp: { fromDate: (date: Date) => ({ ts: date.toISOString() }) },
  FieldPath: { documentId: () => "__name__" },
}));

import { findEventById, findUpcomingEvents } from "./event-repository";

const stored = (title: string) => ({
  title,
  type: "workshop",
  startsAt: { toDate: () => new Date("2099-01-01T10:00:00.000Z") },
  location: "Lab",
  description: "Hands-on session.",
  capacity: 20,
  registeredCount: 0,
  createdAt: { toDate: () => new Date("2098-01-01T00:00:00.000Z") },
  createdBy: "admin",
});

describe("event repository", () => {
  beforeEach(() => {
    calls.length = 0;
    docs = [];
    single = { exists: false, id: "", data: () => undefined };
  });

  it("queries upcoming events soonest first, with a stable tie-break and a limit", async () => {
    docs = [{ id: "e1", data: () => stored("One") }];
    const events = await findUpcomingEvents({ now: new Date("2099-01-01T00:00:00.000Z"), limit: 7 });

    expect(calls).toEqual([
      ["where", "startsAt", ">=", { ts: "2099-01-01T00:00:00.000Z" }],
      ["orderBy", "startsAt"],
      ["orderBy", "__name__"],
      ["limit", 7],
    ]);
    expect(events.map((e) => [e.id, e.title])).toEqual([["e1", "One"]]);
  });

  it("continues after the cursor", async () => {
    await findUpcomingEvents({
      now: new Date("2099-01-01T00:00:00.000Z"),
      limit: 3,
      after: { startsAt: "2099-02-01T10:00:00.000Z", id: "e9" },
    });
    expect(calls).toContainEqual(["startAfter", { ts: "2099-02-01T10:00:00.000Z" }, "e9"]);
  });

  it("returns null for a missing event and the record for an existing one", async () => {
    expect(await findEventById("nope")).toBeNull();

    single = { exists: true, id: "e1", data: () => stored("One") };
    expect(await findEventById("e1")).toMatchObject({ id: "e1", title: "One", startsAt: "2099-01-01T10:00:00.000Z" });
    expect(calls).toContainEqual(["doc", "events", "e1"]);
  });
});
