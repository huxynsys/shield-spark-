import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS, type Achievement } from "@/types/content";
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

const milestone = (over: Partial<Achievement> = {}): Achievement => ({
  id: "a",
  kind: "milestone",
  label: "Events held",
  value: "12",
  details: null,
  issuer: null,
  receivedOn: null,
  imageUrl: null,
  sortOrder: 0,
  ...over,
});
const SUPABASE = "https://demo.supabase.co";
const award = (over: Partial<Achievement> = {}): Achievement =>
  milestone({
    id: "w1",
    kind: "award",
    label: "Best Student Community",
    value: null,
    details: "Given at the national cyber fest.",
    issuer: "NCSA",
    receivedOn: "2024-11-02",
    imageUrl: `${SUPABASE}/storage/v1/object/public/achievement-images/a.png`,
    ...over,
  });
describe("AchievementsSection", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("shows a shield, award or certificate as a card with its picture, giver, date and details", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
    render(<AchievementsSection achievements={[award(), award({ id: "c1", kind: "certificate", label: "ISO course", issuer: null, receivedOn: null })]} />);
    expect(screen.getByRole("heading", { level: 3, name: "Best Student Community" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Award: Best Student Community" })).toBeInTheDocument();
    expect(screen.getByText(/^NCSA ·/)).toBeInTheDocument();
    expect(screen.getByText("2 Nov 2024")).toHaveAttribute("dateTime", "2024-11-02");
    expect(screen.getAllByText("Given at the national cyber fest.")).toHaveLength(2);
    expect(screen.getByText("Certificate")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: /milestone/i })).not.toBeInTheDocument();
  });
  it("shows no picture from outside our own storage", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
    render(<AchievementsSection achievements={[award({ imageUrl: "https://evil.example/a.png" })]} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Best Student Community" })).toBeInTheDocument();
  });
  it("shows milestones and recognitions together", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
    render(<AchievementsSection achievements={[milestone(), award()]} />);
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getAllByRole("list")).toHaveLength(2);
  });
  it("is left out entirely when there are no achievements", () => {
    const { container } = render(<AchievementsSection achievements={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows each value with its label", () => {
    render(
      <AchievementsSection
        achievements={[
          milestone({ id: "a1", label: "Webinars held", value: "12" }),
          milestone({ id: "a2", label: "Members", value: "300+", sortOrder: 1 }),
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
