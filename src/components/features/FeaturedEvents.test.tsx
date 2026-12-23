import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

const { listUpcomingEvents } = vi.hoisted(() => ({ listUpcomingEvents: vi.fn() }));
vi.mock("@/server/services/event-service", () => ({ listUpcomingEvents }));

import { FeaturedEvents } from "./FeaturedEvents";

const event = (n: number): EventRecord => ({
  id: `3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b3${n}`,
  title: `Event ${n}`,
  category: "workshop",
  description: "A hands-on workshop for beginners.",
  startsAt: "2099-02-01T10:00:00Z",
  platform: "Lab 3",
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

describe("FeaturedEvents", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("asks for three upcoming events and shows a card for each, plus a link to all events", async () => {
    listUpcomingEvents.mockResolvedValue({ events: [event(1), event(2), event(3)], nextCursor: null });
    render(await FeaturedEvents());

    expect(listUpcomingEvents).toHaveBeenCalledWith({ limit: 3 });
    expect(screen.getByRole("heading", { level: 2, name: "Upcoming Events" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Event 1", "Event 2", "Event 3"]);
    expect(screen.getByRole("link", { name: "See all events" })).toHaveAttribute("href", "/events");
  });

  it("shows a friendly message when there are no upcoming events", async () => {
    listUpcomingEvents.mockResolvedValue({ events: [], nextCursor: null });
    render(await FeaturedEvents());
    expect(screen.getByText(/No upcoming events yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "get in touch" })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: "See all events" })).toBeInTheDocument();
  });

  it("does not break the page when events fail to load, and shows no error details", async () => {
    listUpcomingEvents.mockRejectedValue(new Error("secret db detail"));
    render(await FeaturedEvents());
    expect(screen.getByText(/could not load events right now/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Events page" })).toHaveAttribute("href", "/events");
    expect(document.body.textContent).not.toContain("secret");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("secret");
  });
});
