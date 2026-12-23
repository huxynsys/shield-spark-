import { describe, expect, it } from "vitest";
import { achievementSchema, siteSettingsSchema, teamMemberSchema } from "./content";

const fields = (schema: { safeParse: (input: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[] }[] } } }, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? [] : (result.error?.issues ?? []).map((issue) => String(issue.path[0]));
};

const member = () => ({
  name: "Asha Khan",
  role: "Founder",
  skills: "Web security, CTFs",
  linkedinUrl: "https://www.linkedin.com/in/asha",
  photoUrl: "https://cdn.example.com/asha.webp",
  sortOrder: 1,
  published: true,
});

describe("teamMemberSchema", () => {
  it("accepts a full profile", () => {
    expect(teamMemberSchema.safeParse(member()).success).toBe(true);
  });

  it("needs only a name and a role, defaulting order to 0 and published to true", () => {
    expect(teamMemberSchema.parse({ name: "Asha Khan", role: "Founder" })).toEqual({
      name: "Asha Khan",
      role: "Founder",
      sortOrder: 0,
      published: true,
    });
  });

  it("treats blank optional fields as not given and reads the order from form text", () => {
    const result = teamMemberSchema.parse({ ...member(), skills: "", linkedinUrl: " ", photoUrl: "", sortOrder: "3" });
    expect(result.skills).toBeUndefined();
    expect(result.linkedinUrl).toBeUndefined();
    expect(result.photoUrl).toBeUndefined();
    expect(result.sortOrder).toBe(3);
  });

  it.each([
    ["name too short", { name: "A" }, "name"],
    ["name with a line break", { name: "Asha\nKhan" }, "name"],
    ["role missing", { role: undefined }, "role"],
    ["skills too long", { skills: "a".repeat(301) }, "skills"],
    ["linkedin on another site", { linkedinUrl: "https://example.com/in/asha" }, "linkedinUrl"],
    ["linkedin look-alike domain", { linkedinUrl: "https://evil-linkedin.com/in/asha" }, "linkedinUrl"],
    ["linkedin with http", { linkedinUrl: "http://linkedin.com/in/asha" }, "linkedinUrl"],
    ["linkedin javascript link", { linkedinUrl: "javascript:alert(1)" }, "linkedinUrl"],
    ["photo with data link", { photoUrl: "data:image/png;base64,AAAA" }, "photoUrl"],
    ["order negative", { sortOrder: -1 }, "sortOrder"],
    ["order above the limit", { sortOrder: 1001 }, "sortOrder"],
    ["order fractional", { sortOrder: 1.5 }, "sortOrder"],
    ["order not a number", { sortOrder: "first" }, "sortOrder"],
  ])("rejects %s and names the field", (_name, patch, field) => {
    expect(fields(teamMemberSchema, { ...member(), ...patch })).toContain(field);
  });

  it("rejects fields the client must not set", () => {
    expect(teamMemberSchema.safeParse({ ...member(), id: "x", createdAt: "now" }).success).toBe(false);
  });
});

describe("achievementSchema", () => {
  const award = () => ({ kind: "award", label: "Best Student Community", details: "Given at the national cyber fest.", issuer: "NCSA", receivedOn: "2024-11-02" });
  it("accepts a milestone with a label and a value, clearing award fields", () => {
    expect(achievementSchema.parse({ label: "Webinars held", value: "12+", details: "ignored" })).toEqual({
      kind: "milestone",
      label: "Webinars held",
      value: "12+",
      details: null,
      issuer: null,
      receivedOn: null,
      sortOrder: 0,
    });
  });
  it.each(["shield", "award", "certificate"])("accepts a %s with details, who gave it and the date, clearing the value", (kind) => {
    expect(achievementSchema.parse({ ...award(), kind, value: "9" })).toEqual({ ...award(), kind, value: null, sortOrder: 0 });
  });
  it("treats who gave it and the date as optional", () => {
    expect(achievementSchema.parse({ ...award(), issuer: "", receivedOn: "" })).toMatchObject({ issuer: null, receivedOn: null });
  });
  it.each([
    ["label too short", { label: "A", value: "12" }, "label"],
    ["value empty", { label: "Webinars held", value: "  " }, "value"],
    ["value too long", { label: "Webinars held", value: "1".repeat(41) }, "value"],
    ["award without details", { ...award(), details: "" }, "details"],
    ["details too long", { ...award(), details: "a".repeat(501) }, "details"],
    ["issuer too long", { ...award(), issuer: "a".repeat(121) }, "issuer"],
    ["date in the wrong format", { ...award(), receivedOn: "02/11/2024" }, "receivedOn"],
    ["date in the future", { ...award(), receivedOn: "2999-01-01" }, "receivedOn"],
    ["unknown kind", { ...award(), kind: "medal" }, "kind"],
  ])("rejects %s", (_name, input, field) => {
    expect(fields(achievementSchema, input)).toContain(field);
  });
  it("gives plain-language messages for the missing value and details", () => {
    const missing = (input: object) => {
      const result = achievementSchema.safeParse(input);
      return result.success ? "" : result.error.issues[0].message;
    };
    expect(missing({ label: "Webinars held" })).toBe("Enter the number, for example 12.");
    expect(missing({ ...award(), details: undefined })).toBe("Enter a few words about what it was for.");
  });
  it("refuses fields it does not know, such as a picture link", () => {
    expect(achievementSchema.safeParse({ ...award(), imageUrl: "https://x.test/a.png" }).success).toBe(false);
  });
});
describe("siteSettingsSchema", () => {
  const settings = () => ({
    contactEmail: "Hello@ShieldSpark.org",
    linkedinUrl: "https://www.linkedin.com/company/shieldspark",
    instagramUrl: "https://www.instagram.com/shieldspark",
    whatsappUrl: "https://chat.whatsapp.com/AbCdEf123",
  });

  it("accepts every setting and lowercases the email", () => {
    const result = siteSettingsSchema.parse(settings());
    expect(result.contactEmail).toBe("hello@shieldspark.org");
    expect(result.whatsappUrl).toBe("https://chat.whatsapp.com/AbCdEf123");
  });

  it("accepts an empty form: blank fields mean remove the setting", () => {
    const result = siteSettingsSchema.parse({ contactEmail: "", linkedinUrl: "", instagramUrl: " ", whatsappUrl: "" });
    expect(Object.values(result).every((value) => value === undefined)).toBe(true);
  });

  it("accepts wa.me links for WhatsApp", () => {
    expect(siteSettingsSchema.safeParse({ whatsappUrl: "https://wa.me/911234567890" }).success).toBe(true);
  });

  it.each([
    ["email without @", { contactEmail: "hello.shieldspark.org" }, "contactEmail"],
    ["email too long", { contactEmail: `${"a".repeat(250)}@mail.com` }, "contactEmail"],
    ["instagram on linkedin", { instagramUrl: "https://www.linkedin.com/in/asha" }, "instagramUrl"],
    ["whatsapp look-alike", { whatsappUrl: "https://whatsapp.com.evil.com/x" }, "whatsappUrl"],
    ["linkedin with http", { linkedinUrl: "http://linkedin.com/company/x" }, "linkedinUrl"],
  ])("rejects %s and names the field", (_name, patch, field) => {
    expect(fields(siteSettingsSchema, { ...settings(), ...patch })).toContain(field);
  });

  it("gives a plain-language email message", () => {
    const result = siteSettingsSchema.safeParse({ contactEmail: "nope" });
    expect(result.success ? "" : result.error.issues[0].message).toBe("Enter an email like name@mail.com.");
  });

  it("rejects unknown settings", () => {
    expect(siteSettingsSchema.safeParse({ twitterUrl: "https://x.com/a" }).success).toBe(false);
  });
});
