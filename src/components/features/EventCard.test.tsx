import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

vi.mock("next/image", () => ({
  default: ({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} />
  ),
}));

import { EventCard } from "./EventCard";

const NOW = new Date("2099-01-10T12:00:00Z");
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";

const event = (patch: Partial<EventRecord> = {}): EventRecord => ({
  id: ID,
  title: "Intro to Capture The Flag",
  category: "ctf",
  description: "A beginner friendly CTF.",
  startsAt: "2099-01-20T10:00:00Z",
  platform: "Google Meet",
  speaker: "Dr. Asha Rao",
  bannerUrl: null,
  registrationDeadline: "2099-01-18T10:00:00Z",
  capacity: 10,
  registeredCount: 4,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2098-12-01T00:00:00Z",
  ...patch,
});

describe("EventCard", () => {
  it("shows a collaborative event's partner and invites to register", () => {
    render(<EventCard event={event({ isCollaborative: true, partnerName: "Cyber Club", registrationUrl: "https://forms.example.com/ctf", capacity: null, registeredCount: 0 })} timeZone="UTC" now={NOW} />);
    expect(screen.getByText("With Cyber Club")).toBeInTheDocument();
    expect(screen.getByText("Register on partner site")).toBeInTheDocument();
    expect(screen.getByText("Details & register →")).toBeInTheDocument();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("shows the title as the only link, pointing to the event page", () => {
    render(<EventCard event={event()} timeZone="UTC" now={NOW} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent("Intro to Capture The Flag");
    expect(links[0]).toHaveAttribute("href", `/events/${ID}`);
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
  });

  it("shows category, a dated time element with the zone, platform and speaker", () => {
    render(<EventCard event={event()} timeZone="UTC" now={NOW} />);
    expect(screen.getAllByText("CTF").length).toBeGreaterThan(0);
    const time = screen.getByText("Tue 20 Jan 2099, 10:00 AM UTC");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2099-01-20T10:00:00Z");
    expect(screen.getByText("Google Meet · Dr. Asha Rao")).toBeInTheDocument();
  });

  it("leaves the speaker out when there is none", () => {
    render(<EventCard event={event({ speaker: null })} timeZone="UTC" now={NOW} />);
    expect(screen.getByText("Google Meet")).toBeInTheDocument();
  });

  it.each([
    ["open", {}, "6 spots left", "Details & register →"],
    ["full", { registeredCount: 10 }, "Full", "View details →"],
    ["closed", { registrationDeadline: "2099-01-09T10:00:00Z" }, "Registration closed", "View details →"],
    ["past", { startsAt: "2099-01-05T10:00:00Z", registrationDeadline: "2099-01-04T10:00:00Z" }, "Past event", "View details →"],
  ])("shows the %s state", (_state, patch, label, cue) => {
    render(<EventCard event={event(patch)} timeZone="UTC" now={NOW} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText(cue)).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the default banner, with no image, when the event has none", () => {
    render(<EventCard event={event()} timeZone="UTC" now={NOW} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows the uploaded banner when it is in our own storage", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcd.supabase.co");
    const bannerUrl = "https://abcd.supabase.co/storage/v1/object/public/site-images/ctf.webp";
    render(<EventCard event={event({ bannerUrl })} timeZone="UTC" now={NOW} />);
    expect(screen.getByRole("img", { name: "Intro to Capture The Flag banner" })).toHaveAttribute("src", bannerUrl);
  });

  it("ignores a banner link on another site and shows the default banner instead", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcd.supabase.co");
    render(<EventCard event={event({ bannerUrl: "https://evil.example.com/x.png" })} timeZone="UTC" now={NOW} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows the time in the configured zone", () => {
    render(<EventCard event={event()} timeZone="Asia/Kolkata" now={NOW} />);
    expect(screen.getByText("Tue 20 Jan 2099, 3:30 PM GMT+5:30")).toBeInTheDocument();
  });
});
