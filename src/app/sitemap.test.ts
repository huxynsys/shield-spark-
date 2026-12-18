import { beforeEach, describe, expect, it, vi } from "vitest";

const { listUpcomingEvents } = vi.hoisted(() => ({ listUpcomingEvents: vi.fn() }));
vi.mock("@/server/services/event-service", () => ({ listUpcomingEvents }));
import sitemap from "./sitemap";

describe("sitemap", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shieldspark.org");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("lists public pages and every upcoming event across pages, never admin", async () => {
    listUpcomingEvents
      .mockResolvedValueOnce({ events: [{ id: "a", createdAt: "2030-01-01" }], nextCursor: "c1" })
      .mockResolvedValueOnce({ events: [{ id: "b", createdAt: "2030-01-02" }], nextCursor: null });
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toEqual(expect.arrayContaining(["https://shieldspark.org", "https://shieldspark.org/events", "https://shieldspark.org/events/a", "https://shieldspark.org/events/b"]));
    expect(urls.some((url) => url.includes("/admin"))).toBe(false);
    expect(listUpcomingEvents).toHaveBeenLastCalledWith({ limit: 50, cursor: "c1" });
  });

  it("still returns the fixed pages when events cannot be loaded", async () => {
    listUpcomingEvents.mockRejectedValue(new Error("db"));
    expect(await sitemap()).toHaveLength(6);
  });
});
