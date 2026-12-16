import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ deleteEventRequest: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/event-admin-client", () => ({ deleteEventRequest: m.deleteEventRequest }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, refresh: m.refresh }) }));
import { DeleteEventButton } from "./DeleteEventButton";
const view = (registeredCount = 12) => render(<DeleteEventButton eventId="e1" title="Intro to CTF" registeredCount={registeredCount} />);
describe("DeleteEventButton", () => {
  beforeEach(() => vi.resetAllMocks());
  it("deletes nothing on the first click, and asks first with the number of registrations", async () => {
    view();
    await userEvent.click(screen.getByRole("button", { name: "Delete event" }));
    expect(m.deleteEventRequest).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Delete “Intro to CTF”?");
    expect(screen.getByRole("alertdialog")).toHaveTextContent("12 registrations");
  });
  it("uses the singular for one registration", async () => {
    view(1);
    await userEvent.click(screen.getByRole("button", { name: "Delete event" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("1 registration ");
  });
  it("goes back without deleting when the admin keeps the event", async () => {
    view();
    await userEvent.click(screen.getByRole("button", { name: "Delete event" }));
    await userEvent.click(screen.getByRole("button", { name: "Keep event" }));
    expect(screen.getByRole("button", { name: "Delete event" })).toBeInTheDocument();
    expect(m.deleteEventRequest).not.toHaveBeenCalled();
  });
  it("deletes after confirmation and returns to the list", async () => {
    m.deleteEventRequest.mockResolvedValue(null);
    view();
    await userEvent.click(screen.getByRole("button", { name: "Delete event" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, delete it" }));
    expect(m.deleteEventRequest).toHaveBeenCalledWith("e1");
    expect(m.replace).toHaveBeenCalledWith("/admin/events");
  });
  it("shows the error and stays on the page when deleting fails", async () => {
    m.deleteEventRequest.mockResolvedValue("Please sign in.");
    view();
    await userEvent.click(screen.getByRole("button", { name: "Delete event" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, delete it" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please sign in.");
    expect(m.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Yes, delete it" })).toBeEnabled();
  });
});
