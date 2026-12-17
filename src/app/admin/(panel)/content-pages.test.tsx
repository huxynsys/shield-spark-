import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ requireAdminPage: vi.fn(), settings: vi.fn(), list: vi.fn() }));
vi.mock("@/server/auth/admin-session", () => ({ requireAdminPage: m.requireAdminPage }));
vi.mock("@/server/services/content-admin-service", () => ({ loadSettingsForAdmin: m.settings, listAchievementsForAdmin: m.list }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
import AdminAchievementsPage from "./achievements/page";
import AdminSettingsPage from "./settings/page";
describe("admin content pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.requireAdminPage.mockResolvedValue({ id: "a" });
  });
  it("check for an admin before loading anything", async () => {
    m.requireAdminPage.mockRejectedValue(new Error("redirect"));
    await expect(AdminSettingsPage()).rejects.toThrow("redirect");
    await expect(AdminAchievementsPage()).rejects.toThrow("redirect");
    expect(m.settings).not.toHaveBeenCalled();
    expect(m.list).not.toHaveBeenCalled();
  });
  it("shows the settings form with saved values and one h1", async () => {
    m.settings.mockResolvedValue({ contactEmail: "hi@club.org", linkedinUrl: null, instagramUrl: null, whatsappUrl: null });
    render(await AdminSettingsPage());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByLabelText("Contact email")).toHaveValue("hi@club.org");
  });
  it("lists achievements, or says there are none", async () => {
    m.list.mockResolvedValue([{ id: "a1", label: "Events held", value: "12", sortOrder: 0 }]);
    const { unmount } = render(await AdminAchievementsPage());
    expect(screen.getByRole("form", { name: "Edit Events held" })).toBeInTheDocument();
    unmount();
    m.list.mockResolvedValue([]);
    render(await AdminAchievementsPage());
    expect(screen.getByText("No achievements yet.")).toBeInTheDocument();
  });
});
