import { describe, expect, it } from "vitest";
import type { EventRecord } from "@/types/event";
import { buildEventCalendar, calendarFilename, escapeText, foldLine, formatUtc } from "./ics";

const octets = (line: string) => new TextEncoder().encode(line).length;
const unfold = (text: string) => text.replace(/\r\n /g, "");

const event = (patch: Partial<EventRecord> = {}): EventRecord => ({
  id: "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34",
  title: "Intro to Capture The Flag",
  category: "ctf",
  description: "A beginner friendly CTF.",
  startsAt: "2099-03-20T10:30:00.000Z",
  platform: "Google Meet",
  speaker: "Dr. Asha Rao",
  bannerUrl: null,
  registrationDeadline: "2099-03-18T10:00:00.000Z",
  capacity: 40,
  registeredCount: 0,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2098-01-01T00:00:00.000Z",
  ...patch,
});

const NOW = new Date("2099-01-02T03:04:05.000Z");
const URL = "https://shieldspark.org/events/3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const build = (patch: Partial<EventRecord> = {}) => buildEventCalendar({ event: event(patch), url: URL, host: "shieldspark.org", now: NOW });

/** Content lines after unfolding, as [name, value]. Fails on any line that is not a valid property. */
function properties(text: string): [string, string][] {
  return unfold(text)
    .split("\r\n")
    .filter((line) => line !== "")
    .map((line) => {
      const match = /^([A-Z][A-Z-]*)(?:;[^:]*)?:(.*)$/.exec(line);
      if (!match) throw new Error(`Not a valid property line: ${JSON.stringify(line)}`);
      return [match[1], match[2]];
    });
}
const value = (text: string, name: string) => properties(text).find(([n]) => n === name)?.[1];

describe("escapeText", () => {
  it.each([
    ["plain text", "Intro to CTF", "Intro to CTF"],
    ["a comma", "a, b", "a\\, b"],
    ["a semicolon", "a; b", "a\\; b"],
    ["a backslash first, so later escapes are not doubled", "a\\b,c", "a\\\\b\\,c"],
    ["a newline", "line1\nline2", "line1\\nline2"],
    ["a Windows newline", "line1\r\nline2", "line1\\nline2"],
    ["a lone carriage return", "line1\rline2", "line1\\nline2"],
    ["unicode line separators", "a\u2028b\u2029c\u0085d", "a\\nb\\nc\\nd"],
    ["a tab", "a\tb", "a b"],
    ["other control characters", "a\u0000b\u0007c\u001Bd\u007Fe", "abcde"],
    ["non-Latin text", "आशा खान, نام", "आशा खान\\, نام"],
  ])("handles %s", (_name, input, expected) => {
    expect(escapeText(input)).toBe(expected);
  });

  it("never lets text end the line or start a new property", () => {
    const escaped = escapeText("Evil\r\nBEGIN:VEVENT\r\nSUMMARY:pwned");
    expect(escaped).not.toMatch(/[\r\n]/);
    expect(escaped).toBe("Evil\\nBEGIN:VEVENT\\nSUMMARY:pwned");
  });
});

describe("foldLine", () => {
  it("leaves lines of up to 75 octets alone", () => {
    expect(foldLine("a".repeat(75))).toBe("a".repeat(75));
    expect(foldLine("short")).toBe("short");
  });

  it("folds longer lines at 75 octets, starting continuations with one space", () => {
    const folded = foldLine("a".repeat(200)).split("\r\n");
    expect(folded.map(octets)).toEqual([75, 75, 52]);
    expect(folded[1].startsWith(" ")).toBe(true);
    expect(unfold(folded.join("\r\n"))).toBe("a".repeat(200));
  });

  it("counts bytes, not characters, and never splits a multi-byte character", () => {
    const text = "आ".repeat(60) + "😀".repeat(20) + "é".repeat(50);
    const folded = foldLine(text);
    for (const line of folded.split("\r\n")) expect(octets(line)).toBeLessThanOrEqual(75);
    expect(unfold(folded)).toBe(text);
    expect(folded).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });
});

describe("formatUtc", () => {
  it("formats a UTC date-time with zero padding", () => {
    expect(formatUtc(new Date("2099-01-02T03:04:05.000Z"))).toBe("20990102T030405Z");
    expect(formatUtc(new Date("2026-12-31T23:59:59.999Z"))).toBe("20261231T235959Z");
  });

  it("throws on an invalid date", () => {
    expect(() => formatUtc(new Date("nope"))).toThrow("Invalid date.");
  });
});

describe("calendarFilename", () => {
  it.each([
    ["Intro to Capture The Flag", "shieldspark-intro-to-capture-the-flag.ics"],
    ["[Sample] Web Security: Basics!", "shieldspark-sample-web-security-basics.ics"],
    ["Café Night", "shieldspark-cafe-night.ics"],
    ["आशा खान", "shieldspark-event.ics"],
    ["", "shieldspark-event.ics"],
    ['evil"\r\nSet-Cookie: x=1', "shieldspark-evil-set-cookie-x-1.ics"],
    ["../../etc/passwd", "shieldspark-etc-passwd.ics"],
  ])("turns %j into %s", (title, expected) => {
    expect(calendarFilename(title)).toBe(expected);
  });

  it("keeps long titles short and never ends with a hyphen", () => {
    const name = calendarFilename("word ".repeat(40));
    expect(name.length).toBeLessThanOrEqual("shieldspark-".length + 50 + ".ics".length);
    expect(name).not.toMatch(/-\.ics$/);
  });

  it("only ever contains letters, digits, hyphens and one dot", () => {
    expect(calendarFilename('<script>alert("x")</script> ; \\ /')).toMatch(/^[a-z0-9-]+\.ics$/);
  });
});

describe("buildEventCalendar", () => {
  it("uses CRLF line endings throughout, with no bare line feeds, and ends with a line break", () => {
    const text = build();
    expect(text.endsWith("\r\n")).toBe(true);
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("is wrapped in a calendar with a version and a product ID, and has exactly one event", () => {
    const lines = unfold(build()).split("\r\n");
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines.at(-2)).toBe("END:VCALENDAR");
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(1);
    expect(lines.filter((l) => l === "END:VEVENT")).toHaveLength(1);
    expect(value(build(), "VERSION")).toBe("2.0");
    expect(value(build(), "PRODID")).toBe("-//ShieldSpark//Events//EN");
  });

  it("has the properties the format requires, with a stable unique ID", () => {
    const text = build();
    expect(value(text, "UID")).toBe("3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34@shieldspark.org");
    expect(value(text, "DTSTAMP")).toBe("20990102T030405Z");
    expect(value(text, "DTSTART")).toBe("20990320T103000Z");
    expect(value(text, "DURATION")).toBe("PT1H");
    expect(buildEventCalendar({ event: event(), url: URL, host: "shieldspark.org", now: new Date() })).toContain(
      "UID:3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34@shieldspark.org",
    );
  });

  it("converts a start time with an offset to UTC", () => {
    expect(value(build({ startsAt: "2099-03-20T16:00:00+05:30" }), "DTSTART")).toBe("20990320T103000Z");
  });

  it("shows the title, platform, category and page address", () => {
    const text = build();
    expect(value(text, "SUMMARY")).toBe("Intro to Capture The Flag");
    expect(value(text, "LOCATION")).toBe("Google Meet");
    expect(value(text, "CATEGORIES")).toBe("CTF");
    expect(value(text, "URL")).toBe(URL);
    expect(value(text, "STATUS")).toBe("CONFIRMED");
  });

  it("puts the description, speaker and registration link in the description", () => {
    const description = value(build(), "DESCRIPTION") ?? "";
    expect(description).toContain("A beginner friendly CTF.");
    expect(description).toContain("Speaker: Dr. Asha Rao");
    expect(description).toContain("Details and registration: https://shieldspark.org/events/");
    expect(value(build({ speaker: null }), "DESCRIPTION")).not.toContain("Speaker:");
  });

  it("escapes every text field, so commas and semicolons survive", () => {
    const text = build({ title: "Web, Mobile; and Cloud", platform: "Lab 3, Main Block", description: "Bring a laptop; no experience needed." });
    expect(value(text, "SUMMARY")).toBe("Web\\, Mobile\\; and Cloud");
    expect(value(text, "LOCATION")).toBe("Lab 3\\, Main Block");
    expect(value(text, "DESCRIPTION")).toContain("Bring a laptop\\; no experience needed.");
  });

  it("cannot be made to add properties or events through the event text", () => {
    const hostile = "x\r\nBEGIN:VEVENT\r\nSUMMARY:pwned\r\nEND:VEVENT\r\nATTACH:https://evil.example.com";
    const text = build({ title: hostile, description: hostile, platform: hostile, speaker: hostile });
    const names = properties(text).map(([name]) => name);
    expect(names.filter((n) => n === "SUMMARY")).toHaveLength(1);
    expect(names).not.toContain("ATTACH");
    expect(unfold(text).split("\r\n").filter((l) => l === "BEGIN:VEVENT")).toHaveLength(1);
  });

  it("keeps every line within 75 octets, and unfolds back to the same properties", () => {
    const text = build({ title: "आ".repeat(80), description: "word ".repeat(300), platform: "😀".repeat(60) });
    for (const line of text.split("\r\n")) expect(octets(line)).toBeLessThanOrEqual(75);
    expect(() => properties(text)).not.toThrow();
    expect(value(text, "SUMMARY")).toBe("आ".repeat(80));
  });

  it("does not escape the address, which is a URI and not text", () => {
    expect(value(buildEventCalendar({ event: event(), url: "https://shieldspark.org/events/a,b;c", host: "h", now: NOW }), "URL")).toBe("https://shieldspark.org/events/a,b;c");
  });

  it("strips whitespace and control characters from the address", () => {
    const text = buildEventCalendar({ event: event(), url: "https://shieldspark.org/a\r\nATTACH:x", host: "h", now: NOW });
    expect(properties(text).map(([name]) => name)).not.toContain("ATTACH");
  });

  it("builds a safe ID even from an odd host, and rejects an invalid start time", () => {
    const text = buildEventCalendar({ event: event(), url: URL, host: "bad host\r\nX:y", now: NOW });
    expect(value(text, "UID")).toMatch(/^[a-zA-Z0-9-]+@[a-zA-Z0-9.-]+$/);
    expect(() => build({ startsAt: "not a date" })).toThrow("Invalid date.");
  });
});
