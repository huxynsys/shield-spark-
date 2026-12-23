import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdminPage: vi.fn(), getDashboardSummary: vi.fn() }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/dashboard-service", () => ({ getDashboardSummary: m.getDashboardSummary }));
vi.mock("@/lib/site-config", () => ({ getSiteTimeZone: () => "UTC" }));
import AdminHomePage from "./page";

const event = (over = {}) => ({
  id: "e1",
  title: "Intro to CTF",
  category: "ctf",
  description: "d",
  startsAt: "2099-03-07T10:00:00.000Z",
  platform: "Online",
  speaker: null,
  bannerUrl: null,
  registrationDeadline: "2099-03-06T10:00:00.000Z",
  capacity: 40,
  registeredCount: 10,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2099-01-01T00:00:00.000Z",
  ...over,
});
const summary = (over = {}) => ({
  upcomingCount: 2,
  registrationCount: 31,
  unreadCount: 3,
  teamCount: 5,
  nextEvents: [event(), event({ id: "e2", title: "Partner CTF", isCollaborative: true, partnerName: "Cyber Club", capacity: null })],
  latestRegistrations: [{ name: "Asha Khan", eventId: "e1", eventTitle: "Intro to CTF", createdAt: "2099-01-02T10:00:00.000Z" }],
  unreadMessages: [
    { id: "m1", kind: "collaboration", name: "Ravi", email: "r@mail.com", organisation: null, message: "<b>Let us team up</b>", createdAt: "2099-01-02T10:00:00.000Z", readAt: null },
  ],
  ...over,
});

describe("AdminHomePage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.requireAdminPage.mockResolvedValue({ id: "a", email: "a@mail.com" });
    m.getDashboardSummary.mockResolvedValue(summary());
  });

  it("checks for an admin before loading any data", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(AdminHomePage()).rejects.toThrow("redirect");
    expect(m.getDashboardSummary).not.toHaveBeenCalled();
  });

  it("shows one h1, the main action and the counts, each linking to its section", async () => {
    render(await AdminHomePage());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "New event" })).toHaveAttribute("href", "/admin/events/new");
    const glance = screen.getByRole("region", { name: "At a glance" });
    expect(within(glance).getByText("31")).toBeInTheDocument();
    expect(within(glance).getByRole("link", { name: "Next: Intro to CTF" })).toHaveAttribute("href", "/admin/events");
    expect(within(glance).getByRole("link", { name: "Open the inbox" })).toHaveAttribute("href", "/admin/inbox?filter=unread");
  });

  it("lists upcoming events with a date tile and how full they are, and partner events without a count", async () => {
    render(await AdminHomePage());
    const panel = screen.getByRole("region", { name: "Upcoming events" });
    expect(within(panel).getByRole("link", { name: "Intro to CTF" })).toHaveAttribute("href", "/admin/events/e1");
    expect(within(panel).getByText("10 of 40 registered")).toBeInTheDocument();
    expect(within(panel).getAllByText("7")[0]).toBeInTheDocument();
    expect(within(panel).getAllByText("Mar")[0]).toBeInTheDocument();
    expect(within(panel).getByText("Registration on Cyber Club's site")).toBeInTheDocument();
  });

  it("shows unread messages as plain text and links registrations to their event", async () => {
    const { container } = render(await AdminHomePage());
    expect(screen.getByText("<b>Let us team up</b>")).toBeInTheDocument();
    expect(container.querySelector("li b")).toBeNull();
    const latest = screen.getByRole("region", { name: "Latest registrations" });
    expect(within(latest).getByRole("link", { name: "Intro to CTF" })).toHaveAttribute("href", "/admin/registrations?event=e1");
  });

  it("teaches what to do when everything is empty", async () => {
    m.getDashboardSummary.mockResolvedValue(summary({ upcomingCount: 0, unreadCount: 0, nextEvents: [], latestRegistrations: [], unreadMessages: [] }));
    render(await AdminHomePage());
    expect(screen.getByText(/No upcoming events/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create an event" })).toHaveAttribute("href", "/admin/events/new");
    expect(screen.getByText("You have read every message.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Inbox is clear" })).toHaveAttribute("href", "/admin/inbox");
  });
});
