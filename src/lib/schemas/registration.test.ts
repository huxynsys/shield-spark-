import { describe, expect, it } from "vitest";
import { registrationSchema } from "./registration";
const base = {
  name: "Asha Khan",
  email: "asha@mail.com",
  linkedinUrl: "https://www.linkedin.com/in/asha-khan",
  participantType: "student",
  organisation: "FAST NUCES",
};
const fields = (input: unknown) => {
  const result = registrationSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
};
const messageFor = (input: unknown) => {
  const result = registrationSchema.safeParse(input);
  return result.success ? "" : result.error.issues[0].message;
};
describe("registrationSchema", () => {
  it("accepts a valid registration without a CNIC", () => {
    expect(registrationSchema.safeParse(base).success).toBe(true);
  });
  it("trims text, lowercases the email so duplicates match, and treats a blank CNIC as not given", () => {
    const result = registrationSchema.parse({ ...base, name: "  Asha Khan ", email: "  Asha.Khan@Mail.COM ", organisation: " FAST NUCES ", cnic: " " });
    expect(result).toEqual({ ...base, email: "asha.khan@mail.com", cnic: undefined });
  });
  it.each(["3520212345671", "35202-1234567-1", " 35202-12345671 "])("accepts the CNIC %j and stores it with dashes", (cnic) => {
    expect(registrationSchema.parse({ ...base, cnic }).cnic).toBe("35202-1234567-1");
  });
  it("keeps invisible letters used in some scripts", () => {
    expect(registrationSchema.safeParse({ ...base, name: "نام\u200Cخانوادگی" }).success).toBe(true);
  });
  it.each([
    ["name too short", { name: "A" }, "name"],
    ["name too long", { name: "a".repeat(81) }, "name"],
    ["name blank", { name: "   " }, "name"],
    ["name with a control character", { name: "Asha\nKhan" }, "name"],
    ["email without @", { email: "asha.mail.com" }, "email"],
    ["email without a domain", { email: "asha@" }, "email"],
    ["empty email", { email: "" }, "email"],
    ["email too long", { email: `${"a".repeat(250)}@mail.com` }, "email"],
    ["missing email", { email: undefined }, "email"],
    ["missing LinkedIn", { linkedinUrl: undefined }, "linkedinUrl"],
    ["blank LinkedIn", { linkedinUrl: "" }, "linkedinUrl"],
    ["LinkedIn over http", { linkedinUrl: "http://linkedin.com/in/asha" }, "linkedinUrl"],
    ["LinkedIn look-alike domain", { linkedinUrl: "https://evil-linkedin.com/in/asha" }, "linkedinUrl"],
    ["javascript link", { linkedinUrl: "javascript:alert(1)" }, "linkedinUrl"],
    ["LinkedIn too long", { linkedinUrl: `https://linkedin.com/in/${"a".repeat(200)}` }, "linkedinUrl"],
    ["missing participant type", { participantType: undefined }, "participantType"],
    ["unknown participant type", { participantType: "teacher" }, "participantType"],
    ["missing organisation", { organisation: undefined }, "organisation"],
    ["organisation too short", { organisation: "A" }, "organisation"],
    ["organisation too long", { organisation: "a".repeat(121) }, "organisation"],
    ["CNIC too short", { cnic: "12345-123456-1" }, "cnic"],
    ["CNIC with letters", { cnic: "abcde-1234567-1" }, "cnic"],
  ])("rejects %s and names the field", (_name, patch, field) => {
    expect(fields({ ...base, ...patch })).toContain(field);
  });
  it("gives plain-language messages", () => {
    expect(messageFor({ ...base, email: "nope" })).toBe("Enter an email like name@mail.com.");
    expect(messageFor({ ...base, participantType: "x" })).toBe("Choose student or professional.");
    expect(messageFor({ ...base, cnic: "123" })).toBe("Enter your CNIC as 13 digits, like 12345-1234567-1.");
    expect(messageFor({ ...base, linkedinUrl: "https://example.com/asha" })).toBe("LinkedIn profile must be a link on linkedin.com.");
  });
  it("rejects unknown fields", () => {
    expect(registrationSchema.safeParse({ ...base, role: "admin" }).success).toBe(false);
  });
});
