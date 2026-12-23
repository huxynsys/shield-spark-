import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

const { listUpcomingEvents, listPastEvents } = vi.hoisted(() => ({ listUpcomingEvents: vi.fn(), listPastEvents: vi.fn() }));
vi.mock("@/server/services/event-service", () => ({ listUpcomingEvents, listPastEvents }));
vi.mock("next/image", () => ({
  default: ({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} />
  ),
}));

import { InvalidInputError } from "@/server/errors";
import EventsPage, { generateMetadata } from "./page";

const event = (id: string, title: string): EventRecord => ({
  id: `3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b3${id}`,
  title,
  category: "ctf",
  description: "A beginner friendly CTF.",
  startsAt: "2099-02-01T10:00:00Z",
  platform: "Google Meet",
  speaker: null,
  bannerUrl: null,
  registrationDeadline: "2099-01-30T10:00:00Z",
  capacity: 20,
  registeredCount: 0,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2098-12-01T00:00:00Z",
});

const page = (events: EventRecord[], nextCursor: string | null = null) => ({ events, nextCursor });
const render_ = async (params: Record<string, string | string[]> = {}) =>
  render(await EventsPage({ searchParams: Promise.resolve(params) }));
const section = (name: string) => screen.getByRole("region", { name });

describe("EventsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    listUpcomingEvents.mockResolvedValue(page([]));
    listPastEvents.mockResolvedValue(page([]));
  });

  it("has one main landmark, one h1, an h2 for each list, and nothing deeper than h3", async () => {
    await render_();
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Events" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Upcoming Events", "Past Events"]);
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  });

  it("loads the first page of both lists when the address has no page position", async () => {
    await render_();
    expect(listUpcomingEvents).toHaveBeenCalledWith({});
    expect(listPastEvents).toHaveBeenCalledWith({});
  });

  it("shows upcoming and past events in their own sections", async () => {
    listUpcomingEvents.mockResolvedValue(page([event("1", "Next CTF")]));
    listPastEvents.mockResolvedValue(page([event("2", "Old Workshop")]));
    await render_();
    expect(within(section("Upcoming Events")).getByRole("heading", { level: 3, name: "Next CTF" })).toBeInTheDocument();
    expect(within(section("Past Events")).getByRole("heading", { level: 3, name: "Old Workshop" })).toBeInTheDocument();
  });

  it("shows the planned empty states", async () => {
    await render_();
    expect(within(section("Upcoming Events")).getByText("No upcoming events yet.")).toBeInTheDocument();
    expect(within(section("Past Events")).getByText("No past events yet")).toBeInTheDocument();
    expect(screen.getByText("Our previous events will be showcased here once we start organizing them.")).toBeInTheDocument();
  });

  it("passes each list's page position from the address to its own service call", async () => {
    await render_({ upcoming: "u1", past: "p1" });
    expect(listUpcomingEvents).toHaveBeenCalledWith({ cursor: "u1" });
    expect(listPastEvents).toHaveBeenCalledWith({ cursor: "p1" });
  });

  it("uses the first value when a position is repeated in the address", async () => {
    await render_({ upcoming: ["u1", "u2"] });
    expect(listUpcomingEvents).toHaveBeenCalledWith({ cursor: "u1" });
  });

  it("falls back to the first page when the page position cannot be read", async () => {
    listUpcomingEvents.mockRejectedValueOnce(new InvalidInputError("Invalid page cursor.")).mockResolvedValueOnce(page([event("1", "Next CTF")]));
    await render_({ upcoming: "tampered" });
    expect(listUpcomingEvents).toHaveBeenNthCalledWith(1, { cursor: "tampered" });
    expect(listUpcomingEvents).toHaveBeenNthCalledWith(2, {});
    expect(screen.getByRole("heading", { level: 3, name: "Next CTF" })).toBeInTheDocument();
    expect(screen.queryByText(/could not load/)).not.toBeInTheDocument();
  });

  it("keeps one list working when the other fails, and shows no error details", async () => {
    listUpcomingEvents.mockRejectedValue(new Error("secret db detail"));
    listPastEvents.mockResolvedValue(page([event("2", "Old Workshop")]));
    await render_();
    expect(within(section("Upcoming Events")).getByText(/could not load events right now/)).toBeInTheDocument();
    expect(within(section("Past Events")).getByRole("heading", { level: 3, name: "Old Workshop" })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("secret");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("secret");
  });

  it("links to the next page of a list and keeps the other list's position", async () => {
    listUpcomingEvents.mockResolvedValue(page([event("1", "Next CTF")], "u2"));
    await render_({ past: "p1" });
    expect(within(section("Upcoming Events")).getByRole("link", { name: "More events" })).toHaveAttribute(
      "href",
      "/events?upcoming=u2&past=p1#upcoming",
    );
  });

  it("links back to the first page of a list that has moved, keeping the other list's position", async () => {
    listUpcomingEvents.mockResolvedValue(page([event("1", "Next CTF")]));
    await render_({ upcoming: "u1", past: "p1" });
    expect(within(section("Upcoming Events")).getByRole("link", { name: "Back to first page" })).toHaveAttribute(
      "href",
      "/events?past=p1#upcoming",
    );
    expect(within(section("Upcoming Events")).queryByRole("link", { name: "More events" })).not.toBeInTheDocument();
  });

  it("never links to the admin area", async () => {
    listUpcomingEvents.mockResolvedValue(page([event("1", "Next CTF")]));
    await render_();
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
  });
});

describe("generateMetadata", () => {
  it("has a unique title and a description under 160 characters, and is indexable on the first page", async () => {
    const metadata = await generateMetadata({ searchParams: Promise.resolve({}) });
    expect(metadata.title).toBe("Events");
    expect(String(metadata.description).length).toBeLessThanOrEqual(160);
    expect(String(metadata.description)).toMatch(/cybersecurity/);
    expect(metadata.robots).toBeUndefined();
  });

  it("keeps later pages out of search results but lets crawlers follow their links", async () => {
    for (const params of [{ upcoming: "u1" }, { past: "p1" }]) {
      const metadata = await generateMetadata({ searchParams: Promise.resolve(params) });
      expect(metadata.robots).toEqual({ index: false, follow: true });
    }
  });
});

describe("EventsPage category filter", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    listUpcomingEvents.mockResolvedValue(page([]));
    listPastEvents.mockResolvedValue(page([]));
  });

  it("shows the filter above both lists", async () => {
    await render_();
    const filter = screen.getByRole("navigation", { name: "Filter events by category" });
    const firstSection = section("Upcoming Events");
    expect(filter.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true");
  });

  it("asks both lists for the chosen category and marks it current", async () => {
    await render_({ category: "ctf" });
    expect(listUpcomingEvents).toHaveBeenCalledWith({ category: "ctf" });
    expect(listPastEvents).toHaveBeenCalledWith({ category: "ctf" });
    expect(screen.getByRole("link", { name: "CTF" })).toHaveAttribute("aria-current", "true");
  });

  it.each(["party", "CTF", "ctf,workshop", ""])("ignores the unknown category %j and shows all events, with no error", async (category) => {
    await render_({ category });
    expect(listUpcomingEvents).toHaveBeenCalledWith({});
    expect(screen.queryByText(/could not load/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true");
  });

  it("uses the first value when the category is repeated", async () => {
    await render_({ category: ["workshop", "ctf"] });
    expect(listUpcomingEvents).toHaveBeenCalledWith({ category: "workshop" });
  });

  it("sends the category together with the page position", async () => {
    await render_({ category: "ctf", upcoming: "u1" });
    expect(listUpcomingEvents).toHaveBeenCalledWith({ cursor: "u1", category: "ctf" });
  });

  it("keeps the category in the paging links of both lists", async () => {
    listUpcomingEvents.mockResolvedValue(page([event("1", "Next CTF")], "u2"));
    listPastEvents.mockResolvedValue(page([event("2", "Old CTF")], "p2"));
    await render_({ category: "ctf", past: "p1", upcoming: "u1" });
    expect(within(section("Upcoming Events")).getByRole("link", { name: "More events" })).toHaveAttribute(
      "href",
      "/events?category=ctf&upcoming=u2&past=p1#upcoming",
    );
    expect(within(section("Upcoming Events")).getByRole("link", { name: "Back to first page" })).toHaveAttribute(
      "href",
      "/events?category=ctf&past=p1#upcoming",
    );
    expect(within(section("Past Events")).getByRole("link", { name: "More events" })).toHaveAttribute(
      "href",
      "/events?category=ctf&upcoming=u1&past=p2#past",
    );
  });

  it("keeps the first-page fallback working with a tampered cursor and a category", async () => {
    listUpcomingEvents.mockRejectedValueOnce(new InvalidInputError("Invalid page cursor.")).mockResolvedValueOnce(page([event("1", "Next CTF")]));
    await render_({ category: "ctf", upcoming: "tampered" });
    expect(listUpcomingEvents).toHaveBeenNthCalledWith(2, { category: "ctf" });
    expect(screen.getByRole("heading", { level: 3, name: "Next CTF" })).toBeInTheDocument();
  });

  it("names the category in the empty states, and offers All", async () => {
    await render_({ category: "workshop" });
    expect(within(section("Upcoming Events")).getByText("No upcoming workshops yet.")).toBeInTheDocument();
    expect(within(section("Upcoming Events")).getByText(/choose All/)).toBeInTheDocument();
    expect(within(section("Past Events")).getByText("No past workshops yet.")).toBeInTheDocument();
    expect(screen.queryByText(/once we start organizing/)).not.toBeInTheDocument();
  });

  it("describes CTF events as competitions in the empty state", async () => {
    await render_({ category: "ctf" });
    expect(screen.getByText("No upcoming CTF competitions yet.")).toBeInTheDocument();
  });
});

describe("generateMetadata with a category", () => {
  it("keeps filtered views out of search results but lets crawlers follow their links", async () => {
    const metadata = await generateMetadata({ searchParams: Promise.resolve({ category: "ctf" }) });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("stays indexable when the category is unknown, because the page then shows all events", async () => {
    const metadata = await generateMetadata({ searchParams: Promise.resolve({ category: "party" }) });
    expect(metadata.robots).toBeUndefined();
  });
});
