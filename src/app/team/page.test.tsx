import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getTeamMembers } = vi.hoisted(() => ({ getTeamMembers: vi.fn() }));
vi.mock("@/server/services/content-service", () => ({ getTeamMembers }));

import TeamPage, { metadata } from "./page";

const member = (n: number) => ({
  id: `t${n}`,
  name: `Member ${n}`,
  role: "Organiser",
  skills: null,
  linkedinUrl: null,
  photoUrl: null,
  sortOrder: n,
});

describe("TeamPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTeamMembers.mockResolvedValue([]);
  });

  it("shows a friendly coming-soon message and a contact link when no members are published", async () => {
    render(await TeamPage());
    expect(screen.getByText(/Team profiles are coming soon/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  });

  it("shows one card per member, in the order given", async () => {
    getTeamMembers.mockResolvedValue([member(1), member(2), member(3)]);
    render(await TeamPage());
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Member 1", "Member 2", "Member 3"]);
    expect(screen.queryByText(/coming soon/)).not.toBeInTheDocument();
  });

  it("has one main landmark, one h1, an h2 for the section, and nothing deeper than h3", async () => {
    getTeamMembers.mockResolvedValue([member(1)]);
    render(await TeamPage());
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Our Team" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Meet the Team" })).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  });

  it("has a unique title and a description under 160 characters", () => {
    expect(metadata.title).toBe("Our Team");
    expect(String(metadata.description).length).toBeLessThanOrEqual(160);
    expect(String(metadata.description)).toMatch(/cybersecurity/);
  });
});
