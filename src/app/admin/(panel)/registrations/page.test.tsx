import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  requireAdminPage: vi.fn(),
  listEventsForAdmin: vi.fn(),
  listRegistrations: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
}));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/event-admin-service", () => ({ listEventsForAdmin: m.listEventsForAdmin }));
vi.mock("@/server/services/registration-admin-service", () => ({ listRegistrations: m.listRegistrations }));
vi.mock("next/navigation", () => ({ notFound: m.notFound }));
import AdminRegistrationsPage from "./page";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const event = { id: ID, title: "Intro to CTF", startsAt: "2099-01-01T10:00:00.000Z", capacity: 40, registeredCount: 2 };
const reg = (name: string, email: string, more = {}) => ({
  name,
  email,
  linkedinUrl: null,
  participantType: null,
  organisation: null,
  cnic: null,
  createdAt: "2099-01-01T08:00:00.000Z",
  ...more,
});
const page = (sp: { event?: string; page?: string } = {}) => AdminRegistrationsPage({ searchParams: Promise.resolve(sp) });
describe("AdminRegistrationsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.notFound.mockImplementation(() => {
      throw new Error("not-found");
    });
    m.requireAdminPage.mockResolvedValue({ id: "a", email: "a@mail.com" });
    m.listEventsForAdmin.mockResolvedValue({ events: [event], page: 1, pageCount: 1 });
    m.listRegistrations.mockResolvedValue({ event, registrations: [reg("Asha Khan", "asha@mail.com"), reg("<b>Ravi</b>", "r@mail.com")], page: 1, pageCount: 1, total: 2 });
  });
  it("checks for an admin before loading any data", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(page({ event: ID })).rejects.toThrow("redirect");
    expect(m.listEventsForAdmin).not.toHaveBeenCalled();
    expect(m.listRegistrations).not.toHaveBeenCalled();
  });
  it("without an event, lists events to choose from, each linking to its registrations", async () => {
    render(await page());
    expect(screen.getByRole("heading", { level: 1, name: "Registrations" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Intro to CTF/ })).toHaveAttribute("href", `/admin/registrations?event=${ID}`);
    expect(m.listRegistrations).not.toHaveBeenCalled();
  });
  it("with no events, says so", async () => {
    m.listEventsForAdmin.mockResolvedValue({ events: [], page: 1, pageCount: 1 });
    render(await page());
    expect(screen.getByText("No events yet.")).toBeInTheDocument();
  });
  it("with an event, shows its registrations, the spots taken and the export link", async () => {
    render(await page({ event: ID }));
    expect(screen.getByRole("heading", { level: 1, name: "Intro to CTF" })).toBeInTheDocument();
    expect(screen.getByText(/2 of 40 spots taken/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Export CSV/ })).toHaveAttribute("href", `/api/admin/events/${ID}/registrations`);
    expect(screen.getByRole("link", { name: /All events/ })).toHaveAttribute("href", "/admin/registrations");
    expect(screen.getByRole("row", { name: /Asha Khan asha@mail.com/ })).toBeInTheDocument();
  });
  it("shows the newer details, links LinkedIn safely, and marks missing values for older rows", async () => {
    const full = { linkedinUrl: "https://linkedin.com/in/asha", participantType: "student", organisation: "FAST" };
    const bad = { linkedinUrl: "javascript:alert(1)" };
    m.listRegistrations.mockResolvedValue({ event, registrations: [reg("Asha Khan", "a@mail.com", full), reg("Old", "o@mail.com", bad)], page: 1, pageCount: 1, total: 2 });
    render(await page({ event: ID }));
    expect(screen.getByRole("row", { name: /Asha Khan a@mail.com Student FAST/ })).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: /on LinkedIn/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://linkedin.com/in/asha");
    expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getAllByText("Not given").length).toBeGreaterThan(0);
    expect(screen.queryByRole("columnheader", { name: "CNIC" })).not.toBeInTheDocument();
  });
  it("shows the CNIC column for an event that collects it", async () => {
    const cnicEvent = { ...event, collectCnic: true };
    m.listRegistrations.mockResolvedValue({ event: cnicEvent, registrations: [reg("Asha Khan", "a@mail.com", { cnic: "35202-1234567-1" })], page: 1, pageCount: 1, total: 1 });
    render(await page({ event: ID }));
    expect(screen.getByRole("columnheader", { name: "CNIC" })).toBeInTheDocument();
    expect(screen.getByText("35202-1234567-1")).toBeInTheDocument();
  });
  it("shows visitor names as plain text, never as HTML", async () => {
    const { container } = render(await page({ event: ID }));
    expect(container.querySelector("th b")).toBeNull();
    expect(screen.getByText("<b>Ravi</b>")).toBeInTheDocument();
  });
  it("shows an empty state and no export link when no one has registered", async () => {
    m.listRegistrations.mockResolvedValue({ event, registrations: [], page: 1, pageCount: 1, total: 0 });
    render(await page({ event: ID }));
    expect(screen.getByText("No one has registered yet.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Export CSV/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
  it("keeps the event in the paging links", async () => {
    m.listRegistrations.mockResolvedValue({ event, registrations: [reg("A", "a@mail.com")], page: 2, pageCount: 3, total: 60 });
    render(await page({ event: ID, page: "2" }));
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", `/admin/registrations?event=${ID}&page=1`);
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", `/admin/registrations?event=${ID}&page=3`);
  });
  it("returns a real 404 for an unknown event", async () => {
    m.listRegistrations.mockResolvedValue(null);
    await expect(page({ event: "nope" })).rejects.toThrow("not-found");
  });
});
