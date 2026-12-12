import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";
import { AchievementsSection } from "./AchievementsSection";
import { ContactCta } from "./ContactCta";
import { JoinCommunity } from "./JoinCommunity";
import { WhatWeDo } from "./WhatWeDo";
import { WhoWeAre } from "./WhoWeAre";

const SETTINGS = {
  contactEmail: "hello@shieldspark.org",
  linkedinUrl: "https://www.linkedin.com/company/shieldspark",
  instagramUrl: "https://www.instagram.com/shieldspark",
  whatsappUrl: "https://chat.whatsapp.com/AbCdEf",
};

describe("WhoWeAre", () => {
  it("introduces the community and links to the About page", () => {
    render(<WhoWeAre />);
    expect(screen.getByRole("heading", { level: 2, name: "Who We Are" })).toBeInTheDocument();
    expect(screen.getByText(/student-focused cybersecurity community/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Learn more about us" })).toHaveAttribute("href", "/about");
  });
});

describe("WhatWeDo", () => {
  it("lists four activities as h3 cards, including CTFs that run on an outside platform", () => {
    render(<WhatWeDo />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Webinars",
      "Workshops",
      "CTF competitions",
      "Practical activities",
    ]);
    expect(screen.getByText(/runs on an external platform/)).toBeInTheDocument();
  });
});

describe("AchievementsSection", () => {
  it("is left out entirely when there are no achievements", () => {
    const { container } = render(<AchievementsSection achievements={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows each value with its label", () => {
    render(
      <AchievementsSection
        achievements={[
          { id: "a1", label: "Webinars held", value: "12", sortOrder: 0 },
          { id: "a2", label: "Members", value: "300+", sortOrder: 1 },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Our Achievements" })).toBeInTheDocument();
    expect(screen.getByText("300+")).toBeInTheDocument();
    expect(screen.getByText("Webinars held")).toBeInTheDocument();
  });
});

describe("JoinCommunity", () => {
  it("is left out when no social link is set, so there are no dead buttons", () => {
    const { container } = render(<JoinCommunity settings={EMPTY_SETTINGS} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows only the links that are set, each opening in a new tab", () => {
    render(<JoinCommunity settings={{ ...EMPTY_SETTINGS, linkedinUrl: SETTINGS.linkedinUrl, whatsappUrl: SETTINGS.whatsappUrl }} />);
    expect(screen.getByRole("link", { name: "LinkedIn (opens in a new tab)" })).toHaveAttribute("href", SETTINGS.linkedinUrl);
    expect(screen.getByRole("link", { name: "WhatsApp (opens in a new tab)" })).toHaveAttribute("target", "_blank");
    expect(screen.queryByRole("link", { name: /Instagram/ })).not.toBeInTheDocument();
  });
});

describe("ContactCta", () => {
  it("always offers the contact page, and shows no email when none is set", () => {
    render(<ContactCta settings={EMPTY_SETTINGS} />);
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it("also shows the public email when an admin has set one", () => {
    render(<ContactCta settings={SETTINGS} />);
    expect(screen.getByRole("link", { name: "hello@shieldspark.org" })).toHaveAttribute("href", "mailto:hello@shieldspark.org");
  });
});
