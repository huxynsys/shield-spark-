import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUpcomingEvents } = vi.hoisted(() => ({ findUpcomingEvents: vi.fn() }));
vi.mock("@/server/repositories/event-repository", () => ({ findUpcomingEvents }));

import { GET } from "./route";

const SECRET = "a-long-random-cron-secret";
const call = (authorization?: string) =>
  GET(new Request("http://localhost/api/cron/keepalive", { headers: authorization ? { authorization } : {} }));

describe("GET /api/cron/keepalive", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubEnv("CRON_SECRET", SECRET);
    findUpcomingEvents.mockResolvedValue([]);
  });

  it("reads one event and answers ok when the bearer secret matches", async () => {
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(findUpcomingEvents).toHaveBeenCalledWith({ now: expect.any(Date), limit: 1 });
  });

  it.each([
    ["no header", undefined],
    ["a wrong secret", "Bearer wrong-secret-value-here"],
    ["the secret without Bearer", SECRET],
    ["a different scheme", `Basic ${SECRET}`],
    ["an empty header", ""],
  ])("answers 401 and never touches the database with %s", async (_name, header) => {
    const response = await call(header);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false });
    expect(findUpcomingEvents).not.toHaveBeenCalled();
  });

  it("fails closed with the same 401 when CRON_SECRET is missing or too short", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "short");
    expect((await call("Bearer short")).status).toBe(401);
    expect(findUpcomingEvents).not.toHaveBeenCalled();
  });

  it("answers 500 with no details when the database read fails", async () => {
    findUpcomingEvents.mockRejectedValue(new Error("relation public.events secret detail"));
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(500);
    const body = JSON.stringify(await response.json());
    expect(body).toBe('{"ok":false}');
    expect(body).not.toContain("secret detail");
  });

  it("never logs the secret", async () => {
    findUpcomingEvents.mockRejectedValue(new Error("boom"));
    await call(`Bearer ${SECRET}`);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(SECRET);
  });
});

describe("vercel.json", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };

  it("calls the keep-alive route once a day, which the free Hobby plan allows", () => {
    expect(config.crons).toEqual([{ path: "/api/cron/keepalive", schedule: expect.stringMatching(/^\d{1,2} \d{1,2} \* \* \*$/) }]);
  });
});
