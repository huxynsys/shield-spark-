import { describe, expect, it } from "vitest";
import { createEventSchema, updateEventSchema } from "./event";

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const valid = () => ({
  title: "Intro to Capture The Flag",
  category: "ctf",
  description: "A beginner friendly CTF with guided challenges.",
  startsAt: inDays(7),
  platform: "Google Meet",
  speaker: "Dr. Asha Rao",
  bannerUrl: "https://cdn.example.com/banners/ctf.webp",
  registrationDeadline: inDays(5),
  capacity: 40,
});

const errorFields = (input: unknown) => {
  const result = createEventSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
};

describe("createEventSchema", () => {
  describe("collaborative events", () => {
    const collab = () => ({ ...valid(), isCollaborative: true, partnerName: "Cyber Club", registrationUrl: "https://forms.example.com/ctf" });
    it("accepts a partner and link, drops capacity and the CNIC rule", () => {
      const result = createEventSchema.parse({ ...collab(), capacity: 40, collectCnic: true });
      expect(result).toMatchObject({ isCollaborative: true, partnerName: "Cyber Club", registrationUrl: "https://forms.example.com/ctf", capacity: null, collectCnic: false });
    });
    it("needs no capacity", () => {
      expect(createEventSchema.safeParse({ ...collab(), capacity: "" }).success).toBe(true);
    });
    it.each([
      ["partnerName", { partnerName: "" }, "Enter the partner organization's name."],
      ["registrationUrl", { registrationUrl: "" }, "Enter the partner's registration link, starting with https://."],
    ])("requires %s", (field, patch, message) => {
      const result = createEventSchema.safeParse({ ...collab(), ...patch });
      expect(result.success ? [] : result.error.issues.map((i) => [i.path[0], i.message])).toContainEqual([field, message]);
    });
    it.each(["http://forms.example.com", "javascript:alert(1)", "data:text/html,x"])("refuses the unsafe link %s", (registrationUrl) => {
      expect(errorFields({ ...collab(), registrationUrl })).toContain("registrationUrl");
    });
    it("ignores partner details on an event with registration here, which still needs a capacity", () => {
      expect(createEventSchema.parse({ ...valid(), partnerName: "Cyber Club" })).toMatchObject({ partnerName: null, registrationUrl: null, capacity: 40 });
      expect(errorFields({ ...valid(), capacity: "" })).toContain("capacity");
    });
    it("applies the same rules when editing", () => {
      expect(updateEventSchema.safeParse({ ...collab(), partnerName: "" }).success).toBe(false);
      expect(updateEventSchema.parse(collab()).capacity).toBeNull();
    });
  });
  it("does not ask for a CNIC unless told to, and refuses a non-boolean value", () => {
    expect(createEventSchema.parse(valid()).collectCnic).toBe(false);
    expect(createEventSchema.parse({ ...valid(), collectCnic: true }).collectCnic).toBe(true);
    expect(createEventSchema.safeParse({ ...valid(), collectCnic: "yes" }).success).toBe(false);
  });
  it("accepts a valid event with every field", () => {
    expect(createEventSchema.safeParse(valid()).success).toBe(true);
  });

  it("accepts an event without a speaker or banner, including blank form values", () => {
    const withoutOptional: Record<string, unknown> = valid();
    delete withoutOptional.speaker;
    delete withoutOptional.bannerUrl;
    expect(createEventSchema.safeParse(withoutOptional).success).toBe(true);

    const result = createEventSchema.parse({ ...valid(), speaker: "  ", bannerUrl: "" });
    expect(result.speaker).toBeUndefined();
    expect(result.bannerUrl).toBeUndefined();
  });

  it("trims text fields", () => {
    const result = createEventSchema.parse({ ...valid(), title: "  Intro to CTF  ", platform: " Zoom " });
    expect(result.title).toBe("Intro to CTF");
    expect(result.platform).toBe("Zoom");
  });

  it("accepts dates with a timezone offset", () => {
    const startsAt = "2099-01-01T10:00:00+05:30";
    const registrationDeadline = "2098-12-30T10:00:00+05:30";
    expect(createEventSchema.safeParse({ ...valid(), startsAt, registrationDeadline }).success).toBe(true);
  });

  it("lets registration close exactly when the event starts", () => {
    const at = inDays(3);
    expect(createEventSchema.safeParse({ ...valid(), startsAt: at, registrationDeadline: at }).success).toBe(true);
  });

  it.each([
    ["title too short", { title: "Hi" }, "title"],
    ["title too long", { title: "a".repeat(101) }, "title"],
    ["title blank after trim", { title: "     " }, "title"],
    ["title with a line break", { title: "Line\nbreak" }, "title"],
    ["unknown category", { category: "party" }, "category"],
    ["missing category", { category: undefined }, "category"],
    ["old field name type is not enough", { category: undefined, type: "ctf" }, "category"],
    ["start in the past", { startsAt: "2020-01-01T10:00:00Z" }, "startsAt"],
    ["start without a time", { startsAt: "2099-01-01" }, "startsAt"],
    ["start not a date", { startsAt: "tomorrow" }, "startsAt"],
    ["platform too short", { platform: "A" }, "platform"],
    ["platform too long", { platform: "a".repeat(121) }, "platform"],
    ["speaker too short", { speaker: "A" }, "speaker"],
    ["speaker too long", { speaker: "a".repeat(121) }, "speaker"],
    ["banner with http", { bannerUrl: "http://cdn.example.com/a.png" }, "bannerUrl"],
    ["banner with a javascript link", { bannerUrl: "javascript:alert(1)" }, "bannerUrl"],
    ["banner with credentials", { bannerUrl: "https://me:pw@cdn.example.com/a.png" }, "bannerUrl"],
    ["banner over 500 characters", { bannerUrl: `https://cdn.example.com/${"a".repeat(500)}` }, "bannerUrl"],
    ["description too short", { description: "Too short" }, "description"],
    ["description too long", { description: "a".repeat(2001) }, "description"],
    ["deadline in the past", { registrationDeadline: "2020-01-01T10:00:00Z" }, "registrationDeadline"],
    ["deadline missing", { registrationDeadline: undefined }, "registrationDeadline"],
    ["deadline after the start", { startsAt: inDays(3), registrationDeadline: inDays(4) }, "registrationDeadline"],
    ["capacity zero", { capacity: 0 }, "capacity"],
    ["capacity negative", { capacity: -5 }, "capacity"],
    ["capacity fractional", { capacity: 1.5 }, "capacity"],
    ["capacity above the limit", { capacity: 10001 }, "capacity"],
    ["capacity as text", { capacity: "40" }, "capacity"],
  ])("rejects %s and names the field", (_name, patch, field) => {
    expect(errorFields({ ...valid(), ...patch })).toContain(field);
  });

  it("gives a plain-language message when the deadline is after the start", () => {
    const result = createEventSchema.safeParse({ ...valid(), startsAt: inDays(3), registrationDeadline: inDays(4) });
    expect(result.success ? "" : result.error.issues[0].message).toBe(
      "Registration must close before or when the event starts.",
    );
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
describe("updateEventSchema", () => {
  it("accepts dates in the past so a finished event can be corrected", () => {
    const past = { ...valid(), startsAt: inDays(-7), registrationDeadline: inDays(-9) };
    expect(createEventSchema.safeParse(past).success).toBe(false);
    expect(updateEventSchema.safeParse(past).success).toBe(true);
  });
  it("still needs the deadline at or before the start, and rejects unknown fields", () => {
    expect(updateEventSchema.safeParse({ ...valid(), registrationDeadline: inDays(9) }).success).toBe(false);
    expect(updateEventSchema.safeParse({ ...valid(), registeredCount: 5 }).success).toBe(false);
  });
});
