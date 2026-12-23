import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  requireAdminPage: vi.fn(),
  listEventsForAdmin: vi.fn(),
}));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/event-admin-service", () => ({ listEventsForAdmin: m.listEventsForAdmin }));
vi.mock("@/components/features/admin/EventForm", () => ({ EventForm: ({ timeZone }: { timeZone: string }) => <form aria-label={`event form ${timeZone}`} /> }));
import AdminEventsPage from "./page";
import NewEventPage from "./new/page";
const event = (over = {}) => ({
  id: "e1", title: "Intro to CTF", category: "ctf", description: "d", startsAt: "2099-01-01T10:00:00.000Z", platform: "p", speaker: null,
  bannerUrl: null, registrationDeadline: "2098-12-30T10:00:00.000Z", capacity: 40, registeredCount: 12, collectCnic: false, isCollaborative: false, partnerName: null, registrationUrl: null, createdAt: "2024-01-01T00:00:00.000Z", ...over,
});
const page = (p: string | undefined) => AdminEventsPage({ searchParams: Promise.resolve({ page: p }) });
describe("admin events pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.requireAdminPage.mockResolvedValue({ id: "a", email: "a@mail.com" });
    m.listEventsForAdmin.mockResolvedValue({ events: [event(), event({ id: "e2", title: "Old talk", startsAt: "2020-01-01T10:00:00.000Z", registeredCount: 3 })], page: 1, pageCount: 1 });
  });
  it("checks for an admin before loading any data, and loads nothing when the check redirects", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(page(undefined)).rejects.toThrow("redirect");
    expect(m.listEventsForAdmin).not.toHaveBeenCalled();
    await expect(NewEventPage()).rejects.toThrow("redirect");
  });
  it("lists events with category, registrations and upcoming or past status, and a New event button", async () => {
    render(await page(undefined));
    expect(screen.getByRole("heading", { level: 1, name: "Events" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New event" })).toHaveAttribute("href", "/admin/events/new");
    expect(screen.getByRole("link", { name: "Intro to CTF" })).toHaveAttribute("href", "/events/e1");
    expect(screen.getByRole("link", { name: "Edit Intro to CTF" })).toHaveAttribute("href", "/admin/events/e1");
    expect(screen.getByText("12 / 40")).toBeInTheDocument();
    expect(screen.getByText("Upcoming")).toBeInTheDocument();
    expect(screen.getByText("Past")).toBeInTheDocument();
  });
  it("passes the page number on and shows paging links only when there is more than one page", async () => {
    render(await page("2"));
    expect(m.listEventsForAdmin).toHaveBeenCalledWith("2");
    expect(screen.queryByRole("navigation", { name: "Pages" })).not.toBeInTheDocument();
  });
  it("links to the neighbouring pages", async () => {
    m.listEventsForAdmin.mockResolvedValue({ events: [event()], page: 2, pageCount: 3 });
    render(await page("2"));
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/admin/events?page=1");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/admin/events?page=3");
  });
  it("shows an empty state", async () => {
    m.listEventsForAdmin.mockResolvedValue({ events: [], page: 1, pageCount: 1 });
    render(await page(undefined));
    expect(screen.getByText(/No events yet/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
  it("shows the create form with the site time zone", async () => {
    render(await NewEventPage());
    expect(screen.getByRole("heading", { level: 1, name: "New event" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: /event form/ })).toBeInTheDocument();
  });
});
