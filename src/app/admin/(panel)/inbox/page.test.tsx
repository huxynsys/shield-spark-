import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdminPage: vi.fn(), listInbox: vi.fn() }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/inbox-service", () => ({ listInbox: m.listInbox }));
vi.mock("@/components/features/admin/ReadToggleButton", () => ({ ReadToggleButton: ({ read }: { read: boolean }) => <button>{read ? "toggle unread" : "toggle read"}</button> }));
import AdminInboxPage from "./page";
const msg = (over = {}) => ({
  id: "m1", kind: "contact", name: "Asha Khan", email: "asha@mail.com", organisation: null, message: "Hello <b>there</b>\nsecond line",
  createdAt: "2099-01-01T10:00:00.000Z", readAt: null, ...over,
});
const base = { messages: [msg(), msg({ id: "m2", kind: "collaboration", name: "Ravi", email: "ravi@club.org", organisation: "Cyber Club", message: "A joint workshop idea.", readAt: "2099-01-02T10:00:00.000Z" })], page: 1, pageCount: 1, unread: 1, unreadOnly: false };
const page = (sp: { page?: string; filter?: string } = {}) => AdminInboxPage({ searchParams: Promise.resolve(sp) });
describe("AdminInboxPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.requireAdminPage.mockResolvedValue({ id: "a", email: "a@mail.com" });
    m.listInbox.mockResolvedValue(base);
  });
  it("checks for an admin before loading any message", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(page()).rejects.toThrow("redirect");
    expect(m.listInbox).not.toHaveBeenCalled();
  });
  it("passes the page and filter through and says how many are unread", async () => {
    render(await page({ page: "2", filter: "unread" }));
    expect(m.listInbox).toHaveBeenCalledWith("2", "unread");
    expect(screen.getByRole("status")).toHaveTextContent("1 unread message");
  });
  it("shows each message with kind, status, sender, a reply link and the toggle", async () => {
    render(await page());
    expect(screen.getByRole("heading", { level: 1, name: "Inbox" })).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
    const [first, second] = screen.getAllByRole("article");
    expect(first).toHaveTextContent("Unread");
    expect(first).toHaveTextContent("Contact");
    expect(second).toHaveTextContent("Read");
    expect(second).toHaveTextContent("Collaboration");
    expect(screen.getByText(/Cyber Club/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "asha@mail.com" })).toHaveAttribute("href", "mailto:asha@mail.com");
  });
  it("shows visitor text as plain text, never as HTML", async () => {
    const { container } = render(await page());
    expect(container.querySelector("article b")).toBeNull();
    expect(screen.getByText(/Hello <b>there<\/b>/)).toBeInTheDocument();
  });
  it("shows empty states for all and for unread", async () => {
    m.listInbox.mockResolvedValue({ ...base, messages: [], unread: 0 });
    const { unmount } = render(await page());
    expect(screen.getByText("No messages yet.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("No unread messages");
    unmount();
    m.listInbox.mockResolvedValue({ ...base, messages: [], unread: 0, unreadOnly: true });
    render(await page({ filter: "unread" }));
    expect(screen.getByText("You have read every message.")).toBeInTheDocument();
  });
  it("keeps the unread filter in the paging links", async () => {
    m.listInbox.mockResolvedValue({ ...base, page: 2, pageCount: 3, unreadOnly: true });
    render(await page({ page: "2", filter: "unread" }));
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/admin/inbox?filter=unread&page=1");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/admin/inbox?filter=unread&page=3");
  });
});
