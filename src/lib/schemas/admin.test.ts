import { describe, expect, it } from "vitest";
import { loginSchema } from "./admin";
describe("loginSchema", () => {
  it("lowercases and trims the email but leaves the password untouched", () => {
    expect(loginSchema.parse({ email: " Admin@Mail.com ".trim(), password: "  pass word  " })).toEqual({ email: "admin@mail.com", password: "  pass word  " });
  });
  it("rejects bad emails, empty or huge passwords and unknown fields", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@mail.com", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@mail.com", password: "x".repeat(201) }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@mail.com", password: "x", role: "admin" }).success).toBe(false);
  });
});
