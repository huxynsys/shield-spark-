import { describe, expect, it } from "vitest";
import { collaborationSchema, contactSchema } from "./message";

const contact = () => ({ name: "Asha Khan", email: "asha@mail.com", message: "I would like to ask about your next CTF." });
const collab = () => ({ ...contact(), organisation: "Campus Security Club" });

const fields = (schema: { safeParse: (input: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[] }[] } } }, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? [] : (result.error?.issues ?? []).map((issue) => String(issue.path[0]));
};

describe("contactSchema", () => {
  it("accepts a valid message, trimming text and lowercasing the email", () => {
    expect(contactSchema.parse({ name: "  Asha Khan ", email: "  Asha@Mail.COM ", message: "  I would like to ask about a CTF.  " })).toEqual({
      name: "Asha Khan",
      email: "asha@mail.com",
      message: "I would like to ask about a CTF.",
    });
  });

  it("allows line breaks in the message", () => {
    expect(contactSchema.safeParse({ ...contact(), message: "Line one here.\n\nLine two here." }).success).toBe(true);
  });

  it.each([
    ["name too short", { name: "A" }, "name"],
    ["name too long", { name: "a".repeat(81) }, "name"],
    ["name with a line break", { name: "Asha\nKhan" }, "name"],
    ["email without @", { email: "asha.mail.com" }, "email"],
    ["email too long", { email: `${"a".repeat(250)}@mail.com` }, "email"],
    ["message too short", { message: "Hi there" }, "message"],
    ["message too long", { message: "a".repeat(2001) }, "message"],
    ["message with a control character", { message: "Bad \u0000 character here." }, "message"],
    ["message missing", { message: undefined }, "message"],
  ])("rejects %s and names the field", (_name, patch, field) => {
    expect(fields(contactSchema, { ...contact(), ...patch })).toContain(field);
  });

  it("rejects an organisation, and any other unknown field, on the contact form", () => {
    expect(contactSchema.safeParse({ ...contact(), organisation: "Club" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...contact(), kind: "collaboration" }).success).toBe(false);
  });

  it("gives plain-language messages", () => {
    const result = contactSchema.safeParse({ ...contact(), email: "nope", message: "short" });
    const messages = result.success ? [] : result.error.issues.map((i) => i.message);
    expect(messages).toEqual(["Enter an email like name@mail.com.", "Message must be at least 10 characters."]);
  });
});

describe("collaborationSchema", () => {
  it("accepts a valid inquiry with an organisation", () => {
    expect(collaborationSchema.parse(collab()).organisation).toBe("Campus Security Club");
  });

  it.each([
    ["organisation missing", { organisation: undefined }],
    ["organisation blank", { organisation: "   " }],
    ["organisation too short", { organisation: "A" }],
    ["organisation too long", { organisation: "a".repeat(121) }],
    ["organisation with a line break", { organisation: "Club\nSecurity" }],
  ])("rejects %s", (_name, patch) => {
    expect(fields(collaborationSchema, { ...collab(), ...patch })).toContain("organisation");
  });

  it("still checks the shared fields and rejects unknown ones", () => {
    expect(fields(collaborationSchema, { ...collab(), email: "nope" })).toContain("email");
    expect(collaborationSchema.safeParse({ ...collab(), role: "admin" }).success).toBe(false);
  });
});
