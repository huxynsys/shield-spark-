import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ createEventRequest: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/event-admin-client", () => ({ createEventRequest: m.createEventRequest }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, refresh: m.refresh }) }));
import { EventForm } from "./EventForm";
async function fill(user = userEvent.setup()) {
  await user.type(screen.getByLabelText("Title"), "Intro to CTF");
  await user.selectOptions(screen.getByLabelText("Category"), "ctf");
  await user.type(screen.getByLabelText("Description"), "Guided beginner challenges.");
  await user.type(screen.getByLabelText("Starts"), "2099-01-01T10:00");
  await user.type(screen.getByLabelText("Registration closes"), "2098-12-30T10:00");
  await user.type(screen.getByLabelText("Platform"), "Google Meet");
  await user.type(screen.getByLabelText("Capacity"), "40");
  return user;
}
describe("EventForm", () => {
  beforeEach(() => vi.resetAllMocks());
  it("names the time zone beside both time fields", () => {
    render(<EventForm timeZone="Asia/Kolkata" />);
    expect(screen.getAllByText(/Time zone: Asia\/Kolkata/)).toHaveLength(2);
  });
  it("sends the fields as FormData with times converted to UTC, then returns to the list", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "created" });
    render(<EventForm timeZone="Asia/Kolkata" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Create event" }));
    const body = m.createEventRequest.mock.calls[0][0] as FormData;
    expect(body.get("title")).toBe("Intro to CTF");
    expect(body.get("startsAt")).toBe("2099-01-01T04:30:00.000Z");
    expect(body.get("registrationDeadline")).toBe("2098-12-30T04:30:00.000Z");
    expect(body.get("capacity")).toBe("40");
    expect(body.has("banner")).toBe(false);
    expect(m.replace).toHaveBeenCalledWith("/admin/events");
  });
  it("attaches the chosen banner", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "created" });
    render(<EventForm timeZone="UTC" />);
    const user = await fill();
    const file = new File([new Uint8Array([1])], "b.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Banner image (optional)"), file);
    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect((m.createEventRequest.mock.calls[0][0] as FormData).get("banner")).toBeInstanceOf(File);
  });
  it("refuses an oversized banner in the browser without sending anything", async () => {
    render(<EventForm timeZone="UTC" />);
    const user = await fill();
    const big = new File([new Uint8Array(500 * 1024 + 1)], "big.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Banner image (optional)"), big);
    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByRole("link", { name: "The banner must be 500 KB or smaller." })).toBeInTheDocument();
    expect(m.createEventRequest).not.toHaveBeenCalled();
  });
  it("asks for missing dates without sending", async () => {
    render(<EventForm timeZone="UTC" />);
    await userEvent.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByRole("link", { name: "Enter the start date and time." })).toBeInTheDocument();
    expect(m.createEventRequest).not.toHaveBeenCalled();
  });
  it("shows server field errors beside their fields", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "invalid", fieldErrors: { title: "Title must be at least 3 characters." } });
    render(<EventForm timeZone="UTC" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByRole("link", { name: "Title must be at least 3 characters." })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
    expect(m.replace).not.toHaveBeenCalled();
  });
  it("shows a failure message and stays on the form", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "failed", message: "Please sign in." });
    render(<EventForm timeZone="UTC" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByText("Please sign in.")).toBeInTheDocument();
    expect(m.replace).not.toHaveBeenCalled();
  });
});
