import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdminPage: vi.fn(), list: vi.fn(), get: vi.fn(), notFound: vi.fn() }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/team-admin-service", () => ({ listTeamForAdmin: m.list, getTeamMemberForAdmin: m.get }));
vi.mock("next/navigation", () => ({ notFound: m.notFound, useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
import EditTeamMemberPage from "./[id]/page";
import NewTeamMemberPage from "./new/page";
import AdminTeamPage from "./page";
const member = { id: "t1", name: "Asha Khan", role: "Founder", skills: null, linkedinUrl: null, photoUrl: null, sortOrder: 1, published: false };
describe("admin team pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.requireAdminPage.mockResolvedValue({ id: "a" });
    m.notFound.mockImplementation(() => {
      throw new Error("not-found");
    });
  });
  it("check for an admin before loading anything", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(AdminTeamPage()).rejects.toThrow("redirect");
    await expect(EditTeamMemberPage({ params: Promise.resolve({ id: "t1" }) })).rejects.toThrow("redirect");
    await expect(NewTeamMemberPage()).rejects.toThrow("redirect");
    expect(m.list).not.toHaveBeenCalled();
    expect(m.get).not.toHaveBeenCalled();
  });
  it("lists members with their status and an edit link, or an empty message", async () => {
    m.list.mockResolvedValue([member]);
    const { unmount } = render(await AdminTeamPage());
    expect(screen.getByRole("heading", { level: 1, name: "Team" })).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit Asha Khan" })).toHaveAttribute("href", "/admin/team/t1");
    unmount();
    m.list.mockResolvedValue([]);
    render(await AdminTeamPage());
    expect(screen.getByText(/No team members yet/)).toBeInTheDocument();
  });
  it("shows the add form with one h1", async () => {
    render(await NewTeamMemberPage());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Add team member" })).toBeInTheDocument();
  });
  it("shows the edit form with delete, and 404s for an unknown member", async () => {
    m.get.mockResolvedValue(member);
    render(await EditTeamMemberPage({ params: Promise.resolve({ id: "t1" }) }));
    expect(screen.getByLabelText("Name")).toHaveValue("Asha Khan");
    expect(screen.getByRole("button", { name: "Delete team member" })).toBeInTheDocument();
    m.get.mockResolvedValue(null);
    await expect(EditTeamMemberPage({ params: Promise.resolve({ id: "x" }) })).rejects.toThrow("not-found");
  });
});
