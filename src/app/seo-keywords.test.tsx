import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";

vi.mock("@/server/services/content-service", () => ({
  getAchievements: async () => [],
  getSiteSettings: async () => EMPTY_SETTINGS,
  getTeamMembers: async () => [],
}));
vi.mock("@/server/services/event-service", () => ({
  listUpcomingEvents: async () => ({ events: [], nextCursor: null }),
  listPastEvents: async () => ({ events: [], nextCursor: null }),
}));
vi.mock("@/components/features/FeaturedEvents", () => ({ FeaturedEvents: () => null }));
vi.mock("@/components/features/MessageForm", () => ({ MessageForm: () => null }));
vi.mock("next/image", () => ({ default: () => null }));

import AboutPage from "./about/page";
import CollaborationsPage from "./collaborations/page";
import ContactPage from "./contact/page";
import EventsPage from "./events/page";
import HomePage from "./page";
import TeamPage from "./team/page";

const MIN = 1.2;
const MAX = 2.0;

/** The keyword list lives in seo.md only. */
function keywordsFromRules(): { primary: string[]; secondary: string[] } {
  const text = readFileSync(".kiro/steering/seo.md", "utf8");
  const section = text.slice(text.indexOf("## Keywords and density"));
  const line = section.split("\n").find((l) => l.startsWith("- Primary:")) ?? "";
  const [primaryPart, secondaryPart = ""] = line.split("Secondary:");
  const quoted = (part: string) => [...part.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  // The secondary list continues on the next lines until the next bullet.
  const rest = section.slice(section.indexOf(line) + line.length).split("\n- ")[0];
  return { primary: quoted(primaryPart), secondary: quoted(`${secondaryPart}${rest}`) };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const countPhrase = (text: string, phrase: string) => text.match(new RegExp(`\\b${escape(phrase)}s?\\b`, "gi"))?.length ?? 0;

describe("site-wide keyword density (static pages together)", () => {
  const { primary, secondary } = keywordsFromRules();
  let text = "";
  let words = 0;

  beforeAll(async () => {
    const pages = [HomePage(), AboutPage(), TeamPage(), CollaborationsPage(), ContactPage(), EventsPage({ searchParams: Promise.resolve({}) })];
    for (const page of pages) {
      const { container, unmount } = render(await page);
      text += ` ${container.textContent ?? ""}`;
      unmount();
    }
    words = text.split(/\s+/).filter(Boolean).length;
  });

  const density = (phrase: string) => (countPhrase(text, phrase) / words) * 100;

  it("reads the keyword list from seo.md", () => {
    expect(primary).toEqual(["cybersecurity", "cyber security"]);
    expect(secondary).toContain("infosec");
    expect(words).toBeGreaterThan(500);
  });

  it("keeps each primary keyword between 1.2% and 2.0% of all words", () => {
    console.info("primary:", primary.map((k) => `${k} ${density(k).toFixed(2)}%`).join(", "));
    const outside = primary.map((k) => ({ k, d: density(k) })).filter(({ d }) => d < MIN || d > MAX);
    expect(outside).toEqual([]);
  });

  // seo.md: a secondary keyword that cannot reach 1.2% without forced repetition is reported, never padded. Stuffing still fails.
  it("never stuffs a secondary keyword, and reports the ones under 1.2%", () => {
    const report = secondary.map((k) => ({ k, d: density(k) }));
    console.info(`secondary keywords under ${MIN}% of ${words} words:\n${report.filter(({ d }) => d < MIN).map(({ k, d }) => `${k}: ${d.toFixed(2)}%`).join("\n")}`);
    expect(report.filter(({ d }) => d > MAX)).toEqual([]);
  });
});
