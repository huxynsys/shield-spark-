import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

const { getEvent } = vi.hoisted(() => ({ getEvent: vi.fn() }));
vi.mock("@/server/services/event-service", () => ({ getEvent }));

import { GET } from "./route";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const event = (patch: Partial<EventRecord> = {}): EventRecord => ({
  id: ID,
  title: "Intro to Capture The Flag",
  category: "ctf",
  description: "A beginner friendly CTF.",
  startsAt: "2099-03-20T10:30:00.000Z",
  platform: "Google Meet",
  speaker: null,
  bannerUrl: null,
  registrationDeadline: "2099-03-18T10:00:00.000Z",
  capacity: 40,
  registeredCount: 0,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2098-01-01T00:00:00.000Z",
  ...patch,
});
const call = (id = ID, url = `https://shieldspark.org/api/events/${id}/calendar`) => GET(new Request(url), { params: Promise.resolve({ id }) });

describe("GET /api/events/[id]/calendar", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    getEvent.mockResolvedValue(event());
  });

  it("returns a calendar file with the right type, a safe download name and short caching", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shieldspark.org");
    const response = await call();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/calendar; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="shieldspark-intro-to-capture-the-flag.ics"');
    expect(response.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    const body = await response.text();
    expect(body.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(body).toContain("SUMMARY:Intro to Capture The Flag\r\n");
    expect(body).toContain(`URL:https://shieldspark.org/events/${ID}\r\n`);
    expect(body).toContain(`UID:${ID}@shieldspark.org\r\n`);
    expect(getEvent).toHaveBeenCalledWith(ID);
  });

  it("builds the unique ID from the host name only, without a port", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    expect(await (await call()).text()).toContain(`UID:${ID}@localhost\r\n`);
  });

  it("falls back to the address the request came to when the site address is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    const body = await (await call()).text();
    expect(body).toContain(`URL:https://shieldspark.org/events/${ID}\r\n`);
  });

  it("keeps a hostile title out of the headers and out of the file's structure", async () => {
    getEvent.mockResolvedValue(event({ title: 'Evil"\r\nSet-Cookie: a=b\r\nBEGIN:VEVENT' }));
    const response = await call();
    expect(response.headers.get("content-disposition")).toMatch(/^attachment; filename="[a-z0-9-]+\.ics"$/);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect((await response.text()).split("\r\nBEGIN:VEVENT")).toHaveLength(2);
  });

  it("answers 404 with a plain message for an unknown or malformed event, and never caches it", async () => {
    getEvent.mockResolvedValue(null);
    for (const id of [ID, "not-a-uuid"]) {
      const response = await call(id);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "not_found", message: "We could not find that event." });
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("answers 500 with no details when the event cannot be loaded", async () => {
    getEvent.mockRejectedValue(new Error("secret db detail"));
    const response = await call();
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("secret");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("secret");
  });

  it("answers 500, not a broken file, when the event has an invalid start time", async () => {
    getEvent.mockResolvedValue(event({ startsAt: "not a date" }));
    const response = await call();
    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toContain("application/json");
  });
});
