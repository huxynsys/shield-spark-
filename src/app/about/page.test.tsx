import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";

const { getSiteSettings } = vi.hoisted(() => ({ getSiteSettings: vi.fn() }));
vi.mock("@/server/services/content-service", () => ({ getSiteSettings }));
vi.mock("next/image", () => ({
  default: ({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} />
  ),
}));

import AboutPage, { metadata } from "./page";

describe("AboutPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSiteSettings.mockResolvedValue(EMPTY_SETTINGS);
  });

  it("has one main landmark, one h1, and no heading deeper than h3", async () => {
    render(await AboutPage());
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "About ShieldSpark" })).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  });

  it("covers every section from the plan, in order", async () => {
    render(await AboutPage());
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Our Story",
      "Founders and Leadership",
      "Vision",
      "Mission",
      "Core Values",
      "The Meaning Behind Our Name",
      "Our Logo",
      "Our Objectives",
      "Join ShieldSpark",
    ]);
  });

  it("names the founder, the founding date and the five leaders with their roles", async () => {
    render(await AboutPage());
    expect(screen.getByText(/founded by Lal Hussain on 8 December 2026/)).toBeInTheDocument();
    const leaders = screen.getByRole("region", { name: "Founders and Leadership" });
    expect([...leaders.querySelectorAll("h3")].map((h) => h.textContent)).toEqual([
      "Lal Hussain",
      "Muhammad Shahid",
      "Muhammad Zubair",
      "Abdullah Malik",
      "Tamheed Tariq",
    ]);
    expect(leaders).toHaveTextContent("Founder and President");
    expect(leaders).toHaveTextContent("Head of CTFs and Labs");
  });
  it("lists the six core values from the brand document", async () => {
    render(await AboutPage());
    const values = screen.getByRole("region", { name: "Core Values" });
    expect([...values.querySelectorAll("h3")].map((h) => h.textContent)).toEqual([
      "Learning",
      "Practicality",
      "Collaboration",
      "Innovation",
      "Security",
      "Integrity",
    ]);
  });

  it("explains the three parts of the logo and shows it with a descriptive alt text", async () => {
    render(await AboutPage());
    expect(screen.getByRole("heading", { level: 3, name: "Shield: Defense" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Lightning bolt: Speed and offense" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "C, I and A: The CIA triad" })).toBeInTheDocument();
    expect(screen.getByText(/Confidentiality, Integrity and Availability/)).toBeInTheDocument();
    const logo = screen.getByRole("img", { name: /ShieldSpark logo/ });
    expect(logo).toHaveAttribute("src", "/logo-shieldspark.png");
  });

  it("states the vision, mission and tagline from the PDF", async () => {
    render(await AboutPage());
    expect(screen.getByText(/knowledgeable, skilled and collaborative generation/)).toBeInTheDocument();
    expect(screen.getByText(/inclusive and collaborative platform/)).toBeInTheDocument();
    expect(screen.getByText(/Learn \| Build \| Secure \| Innovate/)).toBeInTheDocument();
    expect(screen.getByText(/A student cybersecurity community\./)).toBeInTheDocument();
  });

  it("always offers the events page and shows no social buttons when none are set", async () => {
    render(await AboutPage());
    expect(screen.getByRole("link", { name: "Browse events" })).toHaveAttribute("href", "/events");
    expect(screen.queryByRole("link", { name: /LinkedIn|Instagram|WhatsApp/ })).not.toBeInTheDocument();
  });

  it("shows the community links an admin has set, each opening in a new tab", async () => {
    getSiteSettings.mockResolvedValue({ ...EMPTY_SETTINGS, instagramUrl: "https://www.instagram.com/shieldspark" });
    render(await AboutPage());
    const link = screen.getByRole("link", { name: "Instagram (opens in a new tab)" });
    expect(link).toHaveAttribute("href", "https://www.instagram.com/shieldspark");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("never links to the admin area", async () => {
    render(await AboutPage());
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
  });

  it("has a unique title and a description under 160 characters", () => {
    expect(metadata.title).toBe("About Us");
    expect(String(metadata.description).length).toBeLessThanOrEqual(160);
    expect(String(metadata.description)).toMatch(/cybersecurity/);
  });
});
