import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";

const { getSiteSettings } = vi.hoisted(() => ({ getSiteSettings: vi.fn() }));
vi.mock("@/server/services/content-service", () => ({ getSiteSettings }));

vi.mock("@/components/features/MessageForm", () => ({ MessageForm: ({ kind }: { kind: string }) => <form aria-label={`${kind} form`} /> }));
import CollaborationsPage, { metadata } from "./page";

describe("CollaborationsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSiteSettings.mockResolvedValue(EMPTY_SETTINGS);
  });

  it("has one main landmark, one h1, and no heading deeper than h3", async () => {
    render(await CollaborationsPage());
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Collaborations" })).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  });

  it("covers the sections from the plan, in order", async () => {
    render(await CollaborationsPage());
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Why Collaborate With ShieldSpark?",
      "Collaboration Opportunities",
      "Who We Would Like to Work With",
      "Start a Collaboration",
    ]);
  });

  it("lists the joint webinars and workshops and the event partnerships from the plan", async () => {
    render(await CollaborationsPage());
    const opportunities = screen.getByRole("region", { name: "Collaboration Opportunities" });
    expect([...opportunities.querySelectorAll("h3")].map((h) => h.textContent)).toEqual([
      "Joint webinars and workshops",
      "Event partnerships",
      "Knowledge sharing",
    ]);
    expect(screen.getByText(/external platform/)).toBeInTheDocument();
  });

  it("names the kinds of partner we want to hear from", async () => {
    render(await CollaborationsPage());
    expect(screen.getByText("Other cybersecurity communities")).toBeInTheDocument();
    expect(screen.getByText(/University societies/)).toBeInTheDocument();
    expect(screen.getByText("Industry professionals")).toBeInTheDocument();
  });

  it("leaves out a 'previous collaborations' section because there is nothing to show yet", async () => {
    render(await CollaborationsPage());
    expect(screen.queryByText(/previous collaborations/i)).not.toBeInTheDocument();
  });

  it("shows the collaboration form, and the email only when an admin set one", async () => {
    render(await CollaborationsPage());
    expect(screen.getByRole("form", { name: "collaboration form" })).toBeInTheDocument();
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  });
  it("shows the public email when it is set", async () => {
    getSiteSettings.mockResolvedValue({ ...EMPTY_SETTINGS, contactEmail: "hello@shieldspark.org" });
    render(await CollaborationsPage());
    expect(screen.getByRole("link", { name: "hello@shieldspark.org" })).toHaveAttribute("href", "mailto:hello@shieldspark.org");
  });

  it("never links to the admin area", async () => {
    render(await CollaborationsPage());
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
  });

  it("has a unique title and a description under 160 characters", () => {
    expect(metadata.title).toBe("Collaborations");
    expect(String(metadata.description).length).toBeLessThanOrEqual(160);
    expect(String(metadata.description)).toMatch(/cybersecurity/);
  });
});
