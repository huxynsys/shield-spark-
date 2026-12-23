import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ updateEventRequest: vi.fn(), createEventRequest: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/event-admin-client", () => ({ createEventRequest: m.createEventRequest, updateEventRequest: m.updateEventRequest }));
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
    m.createEventRequest.mockResolvedValue({ kind: "saved" });
    render(<EventForm timeZone="Asia/Kolkata" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Create event" }));
    const body = m.createEventRequest.mock.calls[0][0] as FormData;
    expect(body.get("title")).toBe("Intro to CTF");
    expect(body.get("startsAt")).toBe("2099-01-01T04:30:00.000Z");
    expect(body.get("registrationDeadline")).toBe("2098-12-30T04:30:00.000Z");
    expect(body.get("capacity")).toBe("40");
    expect(body.has("banner")).toBe(false);
    expect(body.get("collectCnic")).toBe("false");
    expect(m.replace).toHaveBeenCalledWith("/admin/events");
  });
  it("for a collaborative event, swaps capacity and CNIC for the partner fields and sends them", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "saved" });
    render(<EventForm timeZone="UTC" />);
    expect(screen.queryByLabelText("Partner organization")).not.toBeInTheDocument();
    const user = await fill();
    await user.click(screen.getByLabelText("Ask for CNIC"));
    await user.click(screen.getByLabelText("Collaborative event"));
    expect(screen.queryByLabelText("Capacity")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Ask for CNIC")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Partner organization"), "Cyber Club");
    await user.type(screen.getByLabelText("Partner registration link"), "https://forms.example.com/ctf");
    await user.click(screen.getByRole("button", { name: "Create event" }));
    const body = m.createEventRequest.mock.calls[0][0] as FormData;
    expect(body.get("isCollaborative")).toBe("true");
    expect(body.get("partnerName")).toBe("Cyber Club");
    expect(body.get("registrationUrl")).toBe("https://forms.example.com/ctf");
    expect(body.get("capacity")).toBe("");
    expect(body.get("collectCnic")).toBe("false");
  });
  it("sends blank partner fields for an event with registration here", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "saved" });
    render(<EventForm timeZone="UTC" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Create event" }));
    const body = m.createEventRequest.mock.calls[0][0] as FormData;
    expect(body.get("isCollaborative")).toBe("false");
    expect(body.get("partnerName")).toBe("");
    expect(body.get("registrationUrl")).toBe("");
  });
  it("sends collectCnic as true when Ask for CNIC is ticked", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "saved" });
    render(<EventForm timeZone="UTC" />);
    const user = await fill();
    await user.click(screen.getByLabelText("Ask for CNIC"));
    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect((m.createEventRequest.mock.calls[0][0] as FormData).get("collectCnic")).toBe("true");
  });
  it("attaches the chosen banner", async () => {
    m.createEventRequest.mockResolvedValue({ kind: "saved" });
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
    const big = new File([new Uint8Array(700 * 1024 + 1)], "big.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Banner image (optional)"), big);
    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByRole("link", { name: "The banner must be 700 KB or smaller." })).toBeInTheDocument();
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
describe("EventForm (editing)", () => {
  const event = {
    id: "e1", title: "Intro to CTF", category: "ctf" as const, description: "Guided beginner challenges.", startsAt: "2099-01-01T04:30:00.000Z",
    platform: "Google Meet", speaker: null, bannerUrl: "https://demo.supabase.co/storage/v1/object/public/event-banners/a.png",
    registrationDeadline: "2098-12-30T04:30:00.000Z", capacity: 40, registeredCount: 12, collectCnic: false, isCollaborative: false, partnerName: null, registrationUrl: null, createdAt: "2024-01-01T00:00:00.000Z",
  };
  beforeEach(() => vi.resetAllMocks());
  it("fills the fields from the event, with times shown in the site time zone", () => {
    render(<EventForm timeZone="Asia/Kolkata" event={event} />);
    expect(screen.getByLabelText("Title")).toHaveValue("Intro to CTF");
    expect(screen.getByLabelText("Category")).toHaveValue("ctf");
    expect(screen.getByLabelText("Starts")).toHaveValue("2099-01-01T10:00");
    expect(screen.getByLabelText("Capacity")).toHaveValue(40);
    expect(screen.getByText(/12 already registered/)).toBeInTheDocument();
    expect(screen.getByLabelText("Ask for CNIC")).not.toBeChecked();
  });
  it("opens a collaborative event with its partner details filled in", () => {
    render(<EventForm timeZone="UTC" event={{ ...event, isCollaborative: true, partnerName: "Cyber Club", registrationUrl: "https://forms.example.com/x", capacity: null }} />);
    expect(screen.getByLabelText("Collaborative event")).toBeChecked();
    expect(screen.getByLabelText("Partner organization")).toHaveValue("Cyber Club");
    expect(screen.getByLabelText("Partner registration link")).toHaveValue("https://forms.example.com/x");
    expect(screen.queryByLabelText("Capacity")).not.toBeInTheDocument();
  });
  it("shows Ask for CNIC ticked for an event that collects it", () => {
    render(<EventForm timeZone="UTC" event={{ ...event, collectCnic: true }} />);
    expect(screen.getByLabelText("Ask for CNIC")).toBeChecked();
  });
  it("saves with the update request, not the create one, and returns to the list", async () => {
    m.updateEventRequest.mockResolvedValue({ kind: "saved" });
    render(<EventForm timeZone="Asia/Kolkata" event={event} />);
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(m.createEventRequest).not.toHaveBeenCalled();
    const [id, body] = m.updateEventRequest.mock.calls[0] as [string, FormData];
    expect(id).toBe("e1");
    expect(body.get("startsAt")).toBe("2099-01-01T04:30:00.000Z");
    expect(body.has("removeBanner")).toBe(false);
    expect(m.replace).toHaveBeenCalledWith("/admin/events");
  });
  it("sends removeBanner only when the box is ticked, and only offers it when there is a banner", async () => {
    m.updateEventRequest.mockResolvedValue({ kind: "saved" });
    render(<EventForm timeZone="UTC" event={event} />);
    await userEvent.click(screen.getByLabelText("Remove the current banner"));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect((m.updateEventRequest.mock.calls[0][1] as FormData).get("removeBanner")).toBe("true");
  });
  it("has no remove option when the event has no banner", () => {
    render(<EventForm timeZone="UTC" event={{ ...event, bannerUrl: null }} />);
    expect(screen.queryByLabelText("Remove the current banner")).not.toBeInTheDocument();
  });
});
