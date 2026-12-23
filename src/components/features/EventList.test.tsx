import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { EventRecord } from "@/types/event";
import { EventList } from "./EventList";

const event = (n: number): EventRecord => ({
  id: `3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b3${n}`,
  title: `Event ${n}`,
  category: "webinar",
  description: "A short session for beginners.",
  startsAt: "2099-02-01T10:00:00Z",
  platform: "Online",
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

const empty = { title: "No past events yet", text: "Our previous events will be showcased here." };

describe("EventList", () => {
  it("shows a card for each event and no paging links when there is only one page", () => {
    render(<EventList result={{ failed: false, events: [event(1), event(2)] }} timeZone="UTC" empty={empty} nextHref={null} firstHref={null} />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Event 1", "Event 2"]);
    expect(screen.queryByRole("link", { name: "More events" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Back to first page" })).not.toBeInTheDocument();
  });

  it("offers More events when there is a next page", () => {
    render(<EventList result={{ failed: false, events: [event(1)] }} timeZone="UTC" empty={empty} nextHref="/events?upcoming=abc#upcoming" firstHref={null} />);
    expect(screen.getByRole("link", { name: "More events" })).toHaveAttribute("href", "/events?upcoming=abc#upcoming");
  });

  it("offers both links on a middle page and only the way back on the last page", () => {
    const { rerender } = render(
      <EventList result={{ failed: false, events: [event(1)] }} timeZone="UTC" empty={empty} nextHref="/next" firstHref="/events#upcoming" />,
    );
    expect(screen.getByRole("link", { name: "Back to first page" })).toHaveAttribute("href", "/events#upcoming");
    expect(screen.getByRole("link", { name: "More events" })).toBeInTheDocument();

    rerender(<EventList result={{ failed: false, events: [event(1)] }} timeZone="UTC" empty={empty} nextHref={null} firstHref="/events#upcoming" />);
    expect(screen.queryByRole("link", { name: "More events" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to first page" })).toBeInTheDocument();
  });

  it("shows the empty message when there are no events at all", () => {
    render(<EventList result={{ failed: false, events: [] }} timeZone="UTC" empty={empty} nextHref={null} firstHref={null} />);
    expect(screen.getByText("No past events yet")).toBeInTheDocument();
    expect(screen.getByText("Our previous events will be showcased here.")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("says there is nothing more, with a way back, when a later page is empty", () => {
    render(<EventList result={{ failed: false, events: [] }} timeZone="UTC" empty={empty} nextHref={null} firstHref="/events#past" />);
    expect(screen.getByText("There are no more events on this page.")).toBeInTheDocument();
    expect(screen.queryByText("No past events yet")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to first page" })).toHaveAttribute("href", "/events#past");
  });

  it("shows a short error message without details when loading failed", () => {
    render(<EventList result={{ failed: true }} timeZone="UTC" empty={empty} nextHref={null} firstHref={null} />);
    expect(screen.getByText(/could not load events right now/)).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
