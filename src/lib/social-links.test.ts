import { describe, expect, it } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";
import { socialLinks } from "./social-links";

describe("socialLinks", () => {
  it("returns nothing when no link is set", () => {
    expect(socialLinks(EMPTY_SETTINGS)).toEqual([]);
  });

  it("returns only the links that are set, in a fixed order", () => {
    const settings = { ...EMPTY_SETTINGS, whatsappUrl: "https://wa.me/1", linkedinUrl: "https://www.linkedin.com/company/x" };
    expect(socialLinks(settings)).toEqual([
      { name: "LinkedIn", href: "https://www.linkedin.com/company/x" },
      { name: "WhatsApp", href: "https://wa.me/1" },
    ]);
  });

  it("ignores the contact email", () => {
    expect(socialLinks({ ...EMPTY_SETTINGS, contactEmail: "hello@shieldspark.org" })).toEqual([]);
  });
});
