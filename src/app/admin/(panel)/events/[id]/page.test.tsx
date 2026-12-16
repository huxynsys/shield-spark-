import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  requireAdminPage: vi.fn(),
  getEvent: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
}));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/event-service", () => ({ getEvent: m.getEvent }));
vi.mock("next/navigation", () => ({ notFound: m.notFound }));
vi.mock("@/components/features/admin/EventForm", () => ({ EventForm: ({ event }: { event: { title: string } }) => <form aria-label={`edit ${event.title}`} /> }));
vi.mock("@/components/features/admin/DeleteEventButton", () => ({ DeleteEventButton: () => <button>Delete event</button> }));
import EditEventPage from "./page";
const call = (id = "e1") => EditEventPage({ params: Promise.resolve({ id }) });
describe("EditEventPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.notFound.mockImplementation(() => {
      throw new Error("not-found");
    });
    m.requireAdminPage.mockResolvedValue({ id: "a", email: "a@mail.com" });
    m.getEvent.mockResolvedValue({ id: "e1", title: "Intro to CTF", registeredCount: 3 });
  });
  it("checks for an admin before reading the event", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(call()).rejects.toThrow("redirect");
    expect(m.getEvent).not.toHaveBeenCalled();
  });
  it("shows the edit form and the delete button", async () => {
    render(await call());
    expect(screen.getByRole("heading", { level: 1, name: "Edit event" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "edit Intro to CTF" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete event" })).toBeInTheDocument();
  });
  it("returns a real 404 for an unknown event", async () => {
    m.getEvent.mockResolvedValue(null);
    await expect(call("nope")).rejects.toThrow("not-found");
  });
});
