import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";

const { getAchievements, getSiteSettings, getTeamMembers } = vi.hoisted(() => ({ getAchievements: vi.fn(), getSiteSettings: vi.fn(), getTeamMembers: vi.fn() }));
vi.mock("@/server/services/content-service", () => ({ getAchievements, getSiteSettings, getTeamMembers }));
vi.mock("@/components/features/FeaturedEvents", () => ({
  FeaturedEvents: () => <section aria-label="Upcoming Events">featured events</section>,
}));

import HomePage from "./page";

describe("HomePage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getAchievements.mockResolvedValue([]);
    getTeamMembers.mockResolvedValue([]);
    getSiteSettings.mockResolvedValue(EMPTY_SETTINGS);
  });

  it("describes the organization for search engines, linking the social profiles that are set", async () => {
    getSiteSettings.mockResolvedValue({ ...EMPTY_SETTINGS, instagramUrl: "https://www.instagram.com/shield.spark" });
    const { container } = render(await HomePage());
    const data = JSON.parse(container.querySelector('script[type="application/ld+json"]')?.textContent ?? "");
    expect(data).toMatchObject({ "@type": "Organization", name: "ShieldSpark", sameAs: ["https://www.instagram.com/shield.spark"] });
  });
  it("has one main landmark, one h1, and no heading deeper than h3", async () => {
    render(await HomePage());
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  });

  it("shows the sections in the planned order, leaving out empty ones", async () => {
    render(await HomePage());
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(["Learn to Spot the Threat", "What We Do", "Who We Are", "Common questions", "Get in Touch"]);
  });

  it("adds achievements and the community links when an admin has set them", async () => {
    getAchievements.mockResolvedValue([{ id: "a1", label: "Webinars held", value: "12", sortOrder: 0 }]);
    getTeamMembers.mockResolvedValue([{ id: "t1", name: "Test Person", role: "Lead", skills: null, linkedinUrl: null, photoUrl: null, sortOrder: 0 }]);
    getSiteSettings.mockResolvedValue({ ...EMPTY_SETTINGS, linkedinUrl: "https://www.linkedin.com/company/shieldspark" });
    render(await HomePage());
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(["Learn to Spot the Threat", "What We Do", "Who We Are", "Meet the Team", "Our Achievements", "Join Our Community", "Common questions", "Get in Touch"]);
  });

  it("still renders when content is empty because the database is down", async () => {
    render(await HomePage());
    expect(screen.getByRole("link", { name: "Browse events" })).toHaveAttribute("href", "/events");
  });
});
