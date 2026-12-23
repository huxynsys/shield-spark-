import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

vi.mock("./RegistrationForm", () => ({
  RegistrationForm: ({ eventId, eventTitle, siteKey }: { eventId: string; eventTitle: string; siteKey?: string }) => (
    <form aria-label="Registration form" data-event={eventId} data-title={eventTitle} data-site-key={siteKey ?? ""} />
  ),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} />
  ),
}));

import { EventDetails } from "./EventDetails";

const NOW = new Date("2099-01-10T12:00:00Z");
const event = (patch: Partial<EventRecord> = {}): EventRecord => ({
  id: "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34",
  title: "Intro to Capture The Flag",
  category: "ctf",
  description: "First line.\nSecond line <b>not bold</b>.",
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
const show = (patch: Partial<EventRecord> = {}, timeZone = "UTC") =>
  render(<EventDetails event={event(patch)} timeZone={timeZone} now={NOW} />);
const COLLAB: Partial<EventRecord> = { isCollaborative: true, partnerName: "Cyber Club", registrationUrl: "https://forms.example.com/ctf", capacity: null, registeredCount: 0 };
describe("EventDetails (collaborative event)", () => {
  it("names the partner and links to the partner's registration page instead of our form", () => {
    show(COLLAB);
    expect(screen.getByText(/In collaboration with/)).toHaveTextContent("In collaboration with Cyber Club");
    const register = screen.getByRole("region", { name: "Register" });
    expect(within(register).queryByRole("form", { name: "Registration form" })).not.toBeInTheDocument();
    const link = within(register).getByRole("link", { name: /Register on partner site/ });
    expect(link).toHaveAttribute("href", "https://forms.example.com/ctf");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(register).toHaveTextContent("Cyber Club handles registration");
    expect(screen.queryByText(/spots left/)).not.toBeInTheDocument();
  });
  it("shows no partner link once registration has closed, or for an unsafe link", () => {
    show({ ...COLLAB, registrationDeadline: "2099-01-09T10:00:00Z" });
    expect(screen.queryByRole("link", { name: /Register on partner site/ })).not.toBeInTheDocument();
  });
  it("never renders a link that is not https", () => {
    show({ ...COLLAB, registrationUrl: "javascript:alert(1)" });
    expect(screen.queryByRole("link", { name: /Register on partner site/ })).not.toBeInTheDocument();
  });
});
const details = () => screen.getByRole("region", { name: "Event details" });

describe("EventDetails", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("has one h1 with the title, h2 sections, nothing deeper, and a way back to all events", () => {
    show();
    expect(screen.getByRole("heading", { level: 1, name: "Intro to Capture The Flag" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["About this event", "Event details", "Register"]);
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    expect(screen.getByRole("link", { name: "All events" })).toHaveAttribute("href", "/events");
  });

  it("shows the description as text, keeping line breaks and never as HTML", () => {
    show();
    const about = screen.getByRole("region", { name: "About this event" });
    expect(about).toHaveTextContent("Second line <b>not bold</b>.");
    expect(about.querySelector("b")).toBeNull();
    expect(about.querySelector("p")).toHaveClass("whitespace-pre-line");
  });

  it("lists when, where, speaker, deadline and availability, with times in the site time zone", () => {
    show({}, "Asia/Kolkata");
    const panel = within(details());
    expect(panel.getByText("When").nextSibling).toHaveTextContent("Tue 20 Jan 2099, 3:30 PM GMT+5:30");
    expect(panel.getByText("When").nextSibling?.firstChild).toHaveAttribute("datetime", "2099-01-20T10:00:00Z");
    expect(panel.getByText("Where").nextSibling).toHaveTextContent("Google Meet");
    expect(panel.getByText("Speaker").nextSibling).toHaveTextContent("Dr. Asha Rao");
    expect(panel.getByText("Registration closes").nextSibling).toHaveTextContent("Sun 18 Jan 2099, 3:30 PM GMT+5:30");
    expect(panel.getByText("Availability").nextSibling).toHaveTextContent("6 spots left");
  });

  it("leaves out the speaker row when there is no speaker", () => {
    show({ speaker: null });
    expect(within(details()).queryByText("Speaker")).not.toBeInTheDocument();
  });

  it.each([
    ["open", {}, "Registration is open until Sun 18 Jan 2099, 10:00 AM UTC."],
    ["full", { registeredCount: 10 }, "This event is full."],
    ["closed", { registrationDeadline: "2099-01-09T10:00:00Z" }, "Registration closed on Fri 9 Jan 2099, 10:00 AM UTC."],
    ["past", { startsAt: "2099-01-05T10:00:00Z", registrationDeadline: "2099-01-04T10:00:00Z" }, "This event has already taken place."],
  ])("explains the %s state in the Register section", (_state, patch, text) => {
    show(patch);
    expect(within(screen.getByRole("region", { name: "Register" })).getByText(text)).toBeInTheDocument();
  });

  it("shows the registration form only while registration is open, with the site key from the environment", () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "0xSITE");
    const { unmount } = show();
    const form = screen.getByRole("form", { name: "Registration form" });
    expect(form).toHaveAttribute("data-event", "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34");
    expect(form).toHaveAttribute("data-site-key", "0xSITE");
    unmount();

    for (const patch of [
      { registeredCount: 10 },
      { registrationDeadline: "2099-01-09T10:00:00Z" },
      { startsAt: "2099-01-05T10:00:00Z", registrationDeadline: "2099-01-04T10:00:00Z" },
    ]) {
      const view = show(patch);
      expect(screen.queryByRole("form", { name: "Registration form" })).not.toBeInTheDocument();
      view.unmount();
    }
  });

  it("shows no image when the event has no banner", () => {
    show();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders an uploaded banner from our own storage only", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcd.supabase.co");
    const own = "https://abcd.supabase.co/storage/v1/object/public/site-images/ctf.webp";
    const { unmount } = show({ bannerUrl: own });
    expect(screen.getByRole("img", { name: "Intro to Capture The Flag banner" })).toHaveAttribute("src", own);
    unmount();
    show({ bannerUrl: "https://evil.example.com/x.png" });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("never links to the admin area", () => {
    show();
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
  });

  it("links to the calendar file while the event has not started, in every registration state", () => {
    for (const patch of [{}, { registeredCount: 10 }, { registrationDeadline: "2099-01-09T10:00:00Z" }]) {
      const view = show(patch);
      expect(screen.getByRole("link", { name: "Add to calendar (downloads a file)" })).toHaveAttribute(
        "href",
        "/api/events/3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34/calendar",
      );
      view.unmount();
    }
  });

  it("does not offer the calendar file for an event that has already started", () => {
    show({ startsAt: "2099-01-05T10:00:00Z", registrationDeadline: "2099-01-04T10:00:00Z" });
    expect(screen.queryByRole("link", { name: /Add to calendar/ })).not.toBeInTheDocument();
  });
});
