import { describe, expect, it } from "vitest";
import { registrationSchema } from "./registration";

const fields = (input: unknown) => {
  const result = registrationSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
};

describe("registrationSchema", () => {
  it("accepts a valid registration", () => {
    expect(registrationSchema.safeParse({ name: "Asha Khan", email: "asha@mail.com" }).success).toBe(true);
  });

  it("trims the name and lowercases the email so duplicates match", () => {
    const result = registrationSchema.parse({ name: "  Asha Khan ", email: "  Asha.Khan@Mail.COM " });
    expect(result).toEqual({ name: "Asha Khan", email: "asha.khan@mail.com" });
  });

  it("keeps invisible letters used in some scripts", () => {
    expect(registrationSchema.safeParse({ name: "نام\u200Cخانوادگی", email: "a@mail.com" }).success).toBe(true);
  });

  it.each([
    ["name too short", { name: "A", email: "a@mail.com" }, "name"],
    ["name too long", { name: "a".repeat(81), email: "a@mail.com" }, "name"],
    ["name blank", { name: "   ", email: "a@mail.com" }, "name"],
    ["name with a control character", { name: "Asha\nKhan", email: "a@mail.com" }, "name"],
    ["email without @", { name: "Asha", email: "asha.mail.com" }, "email"],
    ["email without a domain", { name: "Asha", email: "asha@" }, "email"],
    ["empty email", { name: "Asha", email: "" }, "email"],
    ["email too long", { name: "Asha", email: `${"a".repeat(250)}@mail.com` }, "email"],
    ["missing email", { name: "Asha" }, "email"],
  ])("rejects %s and names the field", (_name, input, field) => {
    expect(fields(input)).toContain(field);
  });

  it("gives a plain-language email message", () => {
    const result = registrationSchema.safeParse({ name: "Asha", email: "nope" });
    expect(result.success ? "" : result.error.issues[0].message).toBe("Enter an email like name@mail.com.");
  });

  it("rejects unknown fields", () => {
    expect(registrationSchema.safeParse({ name: "Asha", email: "a@mail.com", role: "admin" }).success).toBe(false);
  });
});
