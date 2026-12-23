import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ getAdmin: vi.fn(), redirect: vi.fn((to: string) => { throw new Error(`redirect:${to}`); }) }));
vi.mock("@/server/auth/admin-session", () => ({ getAdmin: m.getAdmin }));
vi.mock("next/navigation", () => ({ redirect: m.redirect, usePathname: () => "/admin/events", useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/components/features/admin/AdminLoginForm", () => ({ AdminLoginForm: () => <form aria-label="login form" /> }));
vi.mock("@/components/features/admin/SignOutButton", () => ({ SignOutButton: () => <button>Sign out</button> }));
import { metadata as adminMetadata } from "./layout";
import AdminLoginPage from "./login/page";
import AdminPanelLayout from "./(panel)/layout";
describe("admin pages", () => {
  beforeEach(() => vi.clearAllMocks());
  it("keeps every admin page out of search engines", () => {
    expect(adminMetadata.robots).toEqual({ index: false, follow: false });
  });
  it("shows the login form to visitors", async () => {
    m.getAdmin.mockResolvedValue(null);
    render(await AdminLoginPage());
    expect(screen.getByRole("heading", { level: 1, name: "Admin sign in" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "login form" })).toBeInTheDocument();
  });
  it("sends a signed-in admin from the login page to the dashboard", async () => {
    m.getAdmin.mockResolvedValue({ id: "u1", email: "a@mail.com" });
    await expect(AdminLoginPage()).rejects.toThrow("redirect:/admin");
  });
  it("sends anyone who is not a verified admin from the panel to the login page, without rendering the page", async () => {
    m.getAdmin.mockResolvedValue(null);
    await expect(AdminPanelLayout({ children: <p>secret page</p> })).rejects.toThrow("redirect:/admin/login");
  });
  it("shows the panel with the admin's email and a sign-out button", async () => {
    m.getAdmin.mockResolvedValue({ id: "u1", email: "a@mail.com" });
    render(await AdminPanelLayout({ children: <p>inner page</p> }));
    expect(screen.getByText("a@mail.com")).toBeInTheDocument();
    expect(screen.getByText("inner page")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });
  it("shows the section navigation with the current page marked, a menu for phones, and a link back to the site", async () => {
    m.getAdmin.mockResolvedValue({ id: "u1", email: "a@mail.com" });
    render(await AdminPanelLayout({ children: <p>inner page</p> }));
    expect(screen.getByRole("navigation", { name: "Admin" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "View site" })).toHaveAttribute("href", "/");
  });
});
