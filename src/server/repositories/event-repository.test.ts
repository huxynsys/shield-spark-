import { beforeEach, describe, expect, it, vi } from "vitest";

type Call = [string, ...unknown[]];
const calls: Call[] = [];
let result: { data: unknown; error: unknown } = { data: [], error: null };

const { client } = vi.hoisted(() => ({ client: {} as Record<string, unknown> }));
const record = (name: string, terminal = false) =>
  (...args: unknown[]) => {
    calls.push([name, ...args]);
    return terminal ? Promise.resolve(result) : client;
  };
client.from = record("from");
client.select = record("select");
client.gte = record("gte");
client.lt = record("lt");
client.eq = record("eq");
client.order = record("order");
client.or = record("or");
client.limit = record("limit", true);
client.maybeSingle = record("maybeSingle", true);

vi.mock("@/server/supabase/public", () => ({ getSupabasePublic: () => client }));

import { findEventById, findPastEvents, findUpcomingEvents } from "./event-repository";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const NOW = new Date("2099-01-01T00:00:00.000Z");
const row = (title: string) => ({
  id: ID,
  title,
  category: "workshop",
  description: "Hands-on session.",
  starts_at: "2099-02-01T10:00:00+00:00",
  platform: "Lab 3",
  speaker: null,
  banner_url: null,
  registration_deadline: "2099-01-30T10:00:00+00:00",
  capacity: 20,
  registered_count: 0,
  collect_cnic: false,
  is_collaborative: false,
  partner_name: null,
  registration_url: null,
  created_at: "2098-01-01T00:00:00+00:00",
});

const names = () => calls.map(([name]) => name);
const call = (name: string) => calls.find(([n]) => n === name);

describe("event repository", () => {
  beforeEach(() => {
    calls.length = 0;
    result = { data: [], error: null };
  });

  it("reads upcoming events from now, soonest first, with an ID tie-break, only public columns, and a limit", async () => {
    result = { data: [row("One")], error: null };
    const events = await findUpcomingEvents({ now: NOW, limit: 7 });

    expect(calls[0]).toEqual(["from", "events"]);
    expect(String(call("select")?.[1])).not.toContain("created_by");
    expect(call("gte")).toEqual(["gte", "starts_at", "2099-01-01T00:00:00.000Z"]);
    expect(calls.filter(([n]) => n === "order")).toEqual([
      ["order", "starts_at", { ascending: true }],
      ["order", "id", { ascending: true }],
    ]);
    expect(call("limit")).toEqual(["limit", 7]);
    expect(names()).not.toContain("or");
    expect(events[0]).toMatchObject({ title: "One", category: "workshop", startsAt: "2099-02-01T10:00:00.000Z" });
  });

  it("continues upcoming events after the cursor", async () => {
    await findUpcomingEvents({ now: NOW, limit: 3, after: { startsAt: "2099-02-01T10:00:00.000Z", id: ID } });
    expect(call("or")).toEqual([
      "or",
      `starts_at.gt.2099-02-01T10:00:00.000Z,and(starts_at.eq.2099-02-01T10:00:00.000Z,id.gt.${ID})`,
    ]);
  });

  it("reads past events before now, most recent first, and pages backwards", async () => {
    await findPastEvents({ now: NOW, limit: 4, after: { startsAt: "2098-02-01T10:00:00.000Z", id: ID } });
    expect(call("lt")).toEqual(["lt", "starts_at", "2099-01-01T00:00:00.000Z"]);
    expect(calls.filter(([n]) => n === "order")).toEqual([
      ["order", "starts_at", { ascending: false }],
      ["order", "id", { ascending: false }],
    ]);
    expect(String(call("or")?.[1])).toContain("starts_at.lt.2098-02-01T10:00:00.000Z");
  });

  it.each([
    ["a filter-breaking start time", { startsAt: "2099-01-01T00:00:00Z),id.gt.0", id: ID }],
    ["an offset start time", { startsAt: "2099-01-01T00:00:00+05:30", id: ID }],
    ["an ID that is not a UUID", { startsAt: "2099-01-01T00:00:00.000Z", id: "1,or(id.neq.0)" }],
  ])("refuses a cursor with %s before querying", async (_name, after) => {
    await expect(findUpcomingEvents({ now: NOW, limit: 3, after })).rejects.toThrow("Invalid cursor.");
    await expect(findPastEvents({ now: NOW, limit: 3, after })).rejects.toThrow("Invalid cursor.");
    expect(names()).not.toContain("or");
  });

  it("drops a row the database returned in an unexpected shape, and logs only the count", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    result = { data: [row("Good"), { ...row("Bad"), category: "party", starts_at: "never" }], error: null };
    const events = await findUpcomingEvents({ now: NOW, limit: 7 });
    expect(events.map((e) => e.title)).toEqual(["Good"]);
    expect(error).toHaveBeenCalledWith("events: skipped 1 row(s) that did not match the expected shape.");
    error.mockRestore();
  });

  it("refuses a single event row in an unexpected shape", async () => {
    result = { data: { ...row("Bad"), capacity: -1 }, error: null };
    await expect(findEventById(ID)).rejects.toThrow("did not match the expected shape");
  });

  it("throws a generic error without database details when a query fails", async () => {
    result = { data: null, error: { message: "relation public.events secret detail" } };
    const error = await findUpcomingEvents({ now: NOW, limit: 3 }).catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Could not load events.");
    expect((error as Error).message).not.toContain("secret");
  });

  it("returns the event for an ID, or null when none matches", async () => {
    result = { data: row("One"), error: null };
    expect(await findEventById(ID)).toMatchObject({ id: ID, title: "One" });
    expect(call("eq")).toEqual(["eq", "id", ID]);

    result = { data: null, error: null };
    expect(await findEventById(ID)).toBeNull();
  });

  it("throws when the single-event lookup fails", async () => {
    result = { data: null, error: { message: "boom" } };
    await expect(findEventById(ID)).rejects.toThrow("Could not load events.");
  });
});

describe("event repository category filter", () => {
  beforeEach(() => {
    calls.length = 0;
    result = { data: [], error: null };
  });

  it.each([
    ["upcoming", findUpcomingEvents],
    ["past", findPastEvents],
  ])("filters %s events by category with an exact match, and only when one is given", async (_name, find) => {
    await find({ now: NOW, limit: 4, category: "ctf" });
    expect(calls).toContainEqual(["eq", "category", "ctf"]);

    calls.length = 0;
    await find({ now: NOW, limit: 4 });
    expect(calls.some(([name, column]) => name === "eq" && column === "category")).toBe(false);
  });

  it("combines the category with the paging position", async () => {
    await findUpcomingEvents({ now: NOW, limit: 4, category: "workshop", after: { startsAt: "2099-02-01T10:00:00.000Z", id: ID } });
    expect(calls).toContainEqual(["eq", "category", "workshop"]);
    expect(calls.some(([name]) => name === "or")).toBe(true);
  });
});
