import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";

const { getSiteSettings } = vi.hoisted(() => ({ getSiteSettings: vi.fn() }));
vi.mock("@/server/services/content-service", () => ({ getSiteSettings }));

import { Footer, FooterView } from "./Footer";

const FULL = {
  contactEmail: "hello@shieldspark.org",
  linkedinUrl: "https://www.linkedin.com/company/shieldspark",
  instagramUrl: "https://www.instagram.com/shieldspark",
  whatsappUrl: "https://chat.whatsapp.com/AbCdEf",
};

describe("FooterView", () => {
  it("shows the name, tagline, every main link and the current year", () => {
    render(<FooterView settings={EMPTY_SETTINGS} />);
    expect(screen.getByText("Learn | Build | Secure | Innovate")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(nav.querySelectorAll("a")).toHaveLength(6);
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("href", "/events");
    expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();
  });

  it("hides the Connect column when nothing is set, instead of showing empty or invented links", () => {
    render(<FooterView settings={EMPTY_SETTINGS} />);
    expect(screen.queryByRole("heading", { name: "Connect" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /linkedin|instagram|whatsapp/i })).not.toBeInTheDocument();
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it("shows every set link, opening outside links safely in a new tab", () => {
    render(<FooterView settings={FULL} />);
    expect(screen.getByRole("heading", { name: "Connect" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "hello@shieldspark.org" })).toHaveAttribute("href", "mailto:hello@shieldspark.org");
    for (const name of ["LinkedIn", "Instagram", "WhatsApp"]) {
      const link = screen.getByRole("link", { name: new RegExp(name) });
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link).toHaveAccessibleName(`${name} (opens in a new tab)`);
    }
  });

  it("shows only the links that are set", () => {
    render(<FooterView settings={{ ...EMPTY_SETTINGS, instagramUrl: FULL.instagramUrl }} />);
    expect(screen.getByRole("link", { name: /Instagram/ })).toHaveAttribute("href", FULL.instagramUrl);
    expect(screen.queryByRole("link", { name: /LinkedIn/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });

  it("never links to the admin area", () => {
    render(<FooterView settings={FULL} />);
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
  });
});

describe("Footer", () => {
  it("loads the settings and passes them to the view", async () => {
    getSiteSettings.mockResolvedValue(FULL);
    render(await Footer());
    expect(screen.getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", FULL.linkedinUrl);
  });

  it("still renders when the settings are empty", async () => {
    getSiteSettings.mockResolvedValue(EMPTY_SETTINGS);
    render(await Footer());
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
