import { describe, expect, it } from "vitest";
import { createEventSchema } from "./event";

const future = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const valid = () => ({
  title: "Intro to Capture The Flag",
  type: "ctf",
  startsAt: future(),
  location: "Lab 3, Main Block",
  description: "A beginner friendly CTF with guided challenges.",
  capacity: 40,
});

const errorFields = (input: unknown) => {
  const result = createEventSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
};

describe("createEventSchema", () => {
  it("accepts a valid event", () => {
    expect(createEventSchema.safeParse(valid()).success).toBe(true);
  });

  it("trims text fields", () => {
    const result = createEventSchema.parse({ ...valid(), title: "  Intro to CTF  ", location: " Lab 3 " });
    expect(result.title).toBe("Intro to CTF");
    expect(result.location).toBe("Lab 3");
  });

  it("accepts dates with a timezone offset", () => {
    const startsAt = "2099-01-01T10:00:00+05:30";
    expect(createEventSchema.safeParse({ ...valid(), startsAt }).success).toBe(true);
  });

  it.each([
    ["title too short", { title: "Hi" }, "title"],
    ["title too long", { title: "a".repeat(101) }, "title"],
    ["title blank after trim", { title: "     " }, "title"],
    ["title with a line break", { title: "Line\nbreak" }, "title"],
    ["unknown type", { type: "party" }, "type"],
    ["missing type", { type: undefined }, "type"],
    ["date in the past", { startsAt: "2020-01-01T10:00:00Z" }, "startsAt"],
    ["date without a time", { startsAt: "2099-01-01" }, "startsAt"],
    ["not a date", { startsAt: "tomorrow" }, "startsAt"],
    ["location too short", { location: "A" }, "location"],
    ["description too short", { description: "Too short" }, "description"],
    ["description too long", { description: "a".repeat(2001) }, "description"],
    ["capacity zero", { capacity: 0 }, "capacity"],
    ["capacity negative", { capacity: -5 }, "capacity"],
    ["capacity fractional", { capacity: 1.5 }, "capacity"],
    ["capacity above the limit", { capacity: 10001 }, "capacity"],
    ["capacity as text", { capacity: "40" }, "capacity"],
  ])("rejects %s and names the field", (_name, patch, field) => {
    expect(errorFields({ ...valid(), ...patch })).toContain(field);
  });

  it("allows line breaks in the description but not other control characters", () => {
    expect(createEventSchema.safeParse({ ...valid(), description: "Line one.\nLine two is here." }).success).toBe(true);
    expect(errorFields({ ...valid(), description: "Bad \u0000 character here." })).toContain("description");
  });

  it("rejects fields the client must not set", () => {
    const result = createEventSchema.safeParse({ ...valid(), registeredCount: 99, createdBy: "me" });
    expect(result.success).toBe(false);
  });
});
