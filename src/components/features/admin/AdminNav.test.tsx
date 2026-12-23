import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ pathname: "/admin" }));
vi.mock("next/navigation", () => ({ usePathname: () => m.pathname }));
import { AdminMobileMenu, AdminNav, isActive } from "./AdminNav";
describe("isActive", () => {
  it("matches the dashboard only on itself, and other sections on their sub-pages", () => {
    expect(isActive("/admin", "/admin")).toBe(true);
    expect(isActive("/admin/events", "/admin")).toBe(false);
    expect(isActive("/admin/events/new", "/admin/events")).toBe(true);
    expect(isActive("/admin/eventsx", "/admin/events")).toBe(false);
  });
});
describe("AdminNav", () => {
  beforeEach(() => {
    m.pathname = "/admin";
  });
  it("links every section and marks the current one", () => {
    m.pathname = "/admin/events/abc";
    render(<AdminNav />);
    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(nav.querySelectorAll("a")).toHaveLength(7);
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Contact and links" })).toHaveAttribute("href", "/admin/settings");
  });
});
describe("AdminMobileMenu", () => {
  it("opens the sections and the footer, and closes after a choice", async () => {
    const user = userEvent.setup();
    render(<AdminMobileMenu footer={<p>account</p>} />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("account")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Inbox" }));
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
