import { describe, expect, it, vi } from "vitest";
import { createEventSchema } from "../src/lib/schemas/event";
import { SAMPLE_PREFIX, buildSeedEvents, runSeed, toRow } from "./seed.mjs";

const KEY = "service-role-key-TOP-SECRET-0123456789";
const ENV = { NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co", SUPABASE_SERVICE_ROLE_KEY: KEY };

function fakeClient({ existing = 0, countError = null, insertError = null, deleteResult = { count: 3, error: null } } = {}) {
  const calls = [];
  const client = {
    from: (table) => ({
      select: (columns, options) => ({
        like: (column, pattern) => ({
          limit: async () => {
            calls.push(["count", table, column, pattern, options]);
            return { count: existing, error: countError };
          },
        }),
      }),
      insert: async (rows) => {
        calls.push(["insert", table, rows]);
        return { error: insertError };
      },
      delete: (options) => ({
        like: async (column, pattern) => {
          calls.push(["delete", table, column, pattern, options]);
          return deleteResult;
        },
      }),
    }),
  };
  return { calls, client };
}

const setup = (args, extra = {}, env = ENV) => {
  const lines = [];
  const fake = fakeClient(extra);
  const makeClient = vi.fn(() => fake.client);
  const run = () => runSeed({ args, env, log: (line) => lines.push(line), makeClient });
  return { lines, makeClient, calls: fake.calls, run };
};

describe("buildSeedEvents", () => {
  const now = new Date();
  const events = buildSeedEvents(now);

  it("makes two upcoming and two past events covering every category", () => {
    expect(events.filter((e) => new Date(e.startsAt) > now)).toHaveLength(2);
    expect(events.filter((e) => new Date(e.startsAt) < now)).toHaveLength(2);
    expect(new Set(events.map((e) => e.category))).toEqual(new Set(["webinar", "ctf", "workshop"]));
  });

  it("marks every title and description as sample data", () => {
    for (const event of events) {
      expect(event.title.startsWith(SAMPLE_PREFIX)).toBe(true);
      expect(event.description).toMatch(/Sample event/);
    }
  });

  it("closes registration before each event starts", () => {
    for (const event of events) expect(new Date(event.registrationDeadline) <= new Date(event.startsAt)).toBe(true);
  });

  it("gives upcoming events that pass the real event schema", () => {
    for (const event of events.filter((e) => new Date(e.startsAt) > now)) {
      expect(createEventSchema.safeParse({ ...event, speaker: event.speaker ?? undefined, bannerUrl: undefined }).success).toBe(true);
    }
  });

  it("maps schema field names to database columns and sets no server-only columns", () => {
    const row = toRow(events[0]);
    expect(Object.keys(row).sort()).toEqual(
      ["banner_url", "capacity", "category", "description", "platform", "registration_deadline", "speaker", "starts_at", "title"].sort(),
    );
  });
});

describe("runSeed", () => {
  it("dry run prints the plan and the target host, creates no client and hides the key", async () => {
    const { run, lines, makeClient } = setup([]);
    expect(await run()).toBe(0);
    expect(makeClient).not.toHaveBeenCalled();
    const output = lines.join("\n");
    expect(output).toContain("demo.supabase.co");
    expect(output).toContain("Dry run only");
    expect(output).not.toContain(KEY);
  });

  it("dry run of --clear says what it would delete without deleting", async () => {
    const { run, lines, makeClient } = setup(["--clear"]);
    expect(await run()).toBe(0);
    expect(makeClient).not.toHaveBeenCalled();
    expect(lines.join("\n")).toContain(`starts with "${SAMPLE_PREFIX}"`);
  });

  it("inserts four sample rows with --confirm", async () => {
    const { run, calls, makeClient } = setup(["--confirm"]);
    expect(await run()).toBe(0);
    expect(makeClient).toHaveBeenCalledWith(ENV.NEXT_PUBLIC_SUPABASE_URL, KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const insert = calls.find(([name]) => name === "insert");
    expect(insert?.[1]).toBe("events");
    expect(insert?.[2]).toHaveLength(4);
    expect(insert?.[2][0]).toHaveProperty("starts_at");
  });

  it("refuses to insert twice", async () => {
    const { run, calls, lines } = setup(["--confirm"], { existing: 4 });
    expect(await run()).toBe(1);
    expect(calls.some(([name]) => name === "insert")).toBe(false);
    expect(lines.join("\n")).toContain("--clear --confirm");
  });

  it("deletes only rows with the sample prefix on --clear --confirm", async () => {
    const { run, calls, lines } = setup(["--clear", "--confirm"]);
    expect(await run()).toBe(0);
    expect(calls).toEqual([["delete", "events", "title", `${SAMPLE_PREFIX}%`, { count: "exact" }]]);
    expect(lines.join("\n")).toContain("Deleted 3 sample events.");
  });

  it("reports database errors and exits with 1", async () => {
    const insertFailed = setup(["--confirm"], { insertError: { message: "relation events does not exist" } });
    expect(await insertFailed.run()).toBe(1);
    expect(insertFailed.lines.join("\n")).toContain("Insert failed");

    const countFailed = setup(["--confirm"], { countError: { message: "no table" } });
    expect(await countFailed.run()).toBe(1);
    expect(countFailed.lines.join("\n")).toContain("migration 0001");

    const emptyMessage = setup(["--confirm"], { countError: { message: "", code: "PGRST205" } });
    expect(await emptyMessage.run()).toBe(1);
    expect(emptyMessage.lines.join("\n")).toContain("PGRST205");

    const deleteFailed = setup(["--clear", "--confirm"], { deleteResult: { count: null, error: { message: "denied" } } });
    expect(await deleteFailed.run()).toBe(1);
  });

  it("names missing variables without printing any value", async () => {
    const { run, lines, makeClient } = setup(["--confirm"], {}, { NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co" });
    expect(await run()).toBe(1);
    expect(makeClient).not.toHaveBeenCalled();
    expect(lines.join("\n")).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(lines.join("\n")).not.toContain("demo.supabase.co");
  });

  it("rejects an invalid URL and unknown options", async () => {
    expect(await setup(["--confirm"], {}, { ...ENV, NEXT_PUBLIC_SUPABASE_URL: "not a url" }).run()).toBe(1);
    const unknown = setup(["--force"]);
    expect(await unknown.run()).toBe(1);
    expect(unknown.lines.join("\n")).toContain("Unknown option: --force");
    expect(unknown.makeClient).not.toHaveBeenCalled();
  });
});
