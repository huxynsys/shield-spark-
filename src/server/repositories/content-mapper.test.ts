import { describe, expect, it } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";
import { toAchievement, toSiteSettings, toTeamMember, type TeamRow } from "./content-mapper";

const row: TeamRow = {
  id: "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34",
  name: "Asha Khan",
  role: "Founder",
  skills: "Web security",
  linkedin_url: "https://www.linkedin.com/in/asha",
  photo_url: "https://cdn.example.com/asha.webp",
  sort_order: 2,
};

describe("toTeamMember", () => {
  it("renames columns to camelCase", () => {
    expect(toTeamMember(row)).toEqual({
      id: row.id,
      name: "Asha Khan",
      role: "Founder",
      skills: "Web security",
      linkedinUrl: "https://www.linkedin.com/in/asha",
      photoUrl: "https://cdn.example.com/asha.webp",
      sortOrder: 2,
    });
  });

  it("keeps missing links as null", () => {
    const member = toTeamMember({ ...row, skills: null, linkedin_url: null, photo_url: null });
    expect([member.skills, member.linkedinUrl, member.photoUrl]).toEqual([null, null, null]);
  });

  it.each([
    ["javascript:alert(1)"],
    ["http://www.linkedin.com/in/asha"],
    ["https://evil-linkedin.com/in/asha"],
    ["https://user:pw@linkedin.com/in/asha"],
  ])("drops a stored LinkedIn link that is unsafe: %s", (unsafe) => {
    expect(toTeamMember({ ...row, linkedin_url: unsafe }).linkedinUrl).toBeNull();
  });

  it("drops a stored photo link that is not https", () => {
    expect(toTeamMember({ ...row, photo_url: "data:image/png;base64,AAAA" }).photoUrl).toBeNull();
  });
});

describe("toAchievement", () => {
  it("renames columns", () => {
    const row = { id: "a1", kind: "certificate", label: "Webinars held", value: null, details: "d", issuer: "NCSA", received_on: "2024-11-02", image_url: "https://x.test/a.png", sort_order: 1 } as const;
    expect(toAchievement(row)).toEqual({
      id: "a1",
      kind: "certificate",
      label: "Webinars held",
      value: null,
      details: "d",
      issuer: "NCSA",
      receivedOn: "2024-11-02",
      imageUrl: "https://x.test/a.png",
      sortOrder: 1,
    });
  });
  it("drops a picture link that is not https", () => {
    const row = { id: "a1", kind: "award", label: "x", value: null, details: "d", issuer: null, received_on: null, image_url: "javascript:alert(1)", sort_order: 0 } as const;
    expect(toAchievement(row).imageUrl).toBeNull();
  });
});

describe("toSiteSettings", () => {
  it("starts empty so nothing is invented", () => {
    expect(toSiteSettings([])).toEqual(EMPTY_SETTINGS);
  });

  it("maps database keys to settings", () => {
    expect(
      toSiteSettings([
        { key: "contact_email", value: "hello@shieldspark.org" },
        { key: "linkedin_url", value: "https://www.linkedin.com/company/shieldspark" },
        { key: "instagram_url", value: "https://www.instagram.com/shieldspark" },
        { key: "whatsapp_url", value: "https://chat.whatsapp.com/AbCdEf" },
      ]),
    ).toEqual({
      contactEmail: "hello@shieldspark.org",
      linkedinUrl: "https://www.linkedin.com/company/shieldspark",
      instagramUrl: "https://www.instagram.com/shieldspark",
      whatsappUrl: "https://chat.whatsapp.com/AbCdEf",
    });
  });

  it("ignores unknown keys, including ones named like object properties", () => {
    const settings = toSiteSettings([
      { key: "twitter_url", value: "https://x.com/a" },
      { key: "__proto__", value: "https://x.com/a" },
      { key: "constructor", value: "x" },
    ]);
    expect(settings).toEqual(EMPTY_SETTINGS);
  });

  it("drops values that are unsafe or on the wrong site", () => {
    const settings = toSiteSettings([
      { key: "contact_email", value: "not an email" },
      { key: "linkedin_url", value: "javascript:alert(1)" },
      { key: "instagram_url", value: "https://www.linkedin.com/in/asha" },
      { key: "whatsapp_url", value: "https://whatsapp.com.evil.com/x" },
    ]);
    expect(settings).toEqual(EMPTY_SETTINGS);
  });
});
