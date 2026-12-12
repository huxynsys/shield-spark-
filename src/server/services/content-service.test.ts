import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";

const { findPublishedTeamMembers, findAchievements, findSiteSettings } = vi.hoisted(() => ({
  findPublishedTeamMembers: vi.fn(),
  findAchievements: vi.fn(),
  findSiteSettings: vi.fn(),
}));
vi.mock("@/server/repositories/content-repository", () => ({ findPublishedTeamMembers, findAchievements, findSiteSettings }));

import { getAchievements, getSiteSettings, getTeamMembers } from "./content-service";

describe("content service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns what the repository finds", async () => {
    const members = [{ id: "t1", name: "Asha" }];
    const achievements = [{ id: "a1", label: "Webinars", value: "12" }];
    const settings = { ...EMPTY_SETTINGS, contactEmail: "hello@shieldspark.org" };
    findPublishedTeamMembers.mockResolvedValue(members);
    findAchievements.mockResolvedValue(achievements);
    findSiteSettings.mockResolvedValue(settings);

    expect(await getTeamMembers()).toBe(members);
    expect(await getAchievements()).toBe(achievements);
    expect(await getSiteSettings()).toBe(settings);
  });

  it("returns empty content instead of throwing when the database fails, so pages still render", async () => {
    findPublishedTeamMembers.mockRejectedValue(new Error("secret db detail"));
    findAchievements.mockRejectedValue(new Error("secret db detail"));
    findSiteSettings.mockRejectedValue(new Error("secret db detail"));

    expect(await getTeamMembers()).toEqual([]);
    expect(await getAchievements()).toEqual([]);
    expect(await getSiteSettings()).toEqual(EMPTY_SETTINGS);
  });

  it("logs a short note on failure without the error details", async () => {
    findSiteSettings.mockRejectedValue(new Error("secret db detail"));
    await getSiteSettings();
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("could not load site settings");
    expect(logged).not.toContain("secret");
  });
});
