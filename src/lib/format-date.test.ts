import { describe, expect, it } from "vitest";
import { formatEventDate, isValidTimeZone, isoToZonedLocal, zonedTimeToIso } from "./format-date";

describe("formatEventDate", () => {
  it("names the time zone and uses a 12-hour clock", () => {
    expect(formatEventDate("2099-01-01T10:00:00Z", "UTC")).toBe("Thu 1 Jan 2099, 10:00 AM UTC");
    expect(formatEventDate("2099-01-01T10:00:00Z", "Asia/Kolkata")).toBe("Thu 1 Jan 2099, 3:30 PM GMT+5:30");
  });

  it("moves to the previous day when the zone is behind UTC", () => {
    expect(formatEventDate("2099-01-01T00:05:00Z", "America/New_York")).toBe("Wed 31 Dec 2098, 7:05 PM GMT-5");
  });

  it("defaults to UTC and falls back to UTC for an unknown zone", () => {
    expect(formatEventDate("2099-01-01T10:00:00Z")).toBe("Thu 1 Jan 2099, 10:00 AM UTC");
    expect(formatEventDate("2099-01-01T10:00:00Z", "Not/AZone")).toBe("Thu 1 Jan 2099, 10:00 AM UTC");
  });

  it("returns an empty string for an invalid date instead of throwing", () => {
    expect(formatEventDate("soon")).toBe("");
    expect(formatEventDate("")).toBe("");
  });
});

describe("isValidTimeZone", () => {
  it("accepts real zones and rejects others", () => {
    expect(isValidTimeZone("UTC")).toBe(true);
    expect(isValidTimeZone("Asia/Kolkata")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});
describe("zonedTimeToIso", () => {
  it("converts wall-clock time in a fixed-offset zone", () => {
    expect(zonedTimeToIso("2099-01-01T10:00", "Asia/Kolkata")).toBe("2099-01-01T04:30:00.000Z");
    expect(zonedTimeToIso("2099-01-01T10:00", "UTC")).toBe("2099-01-01T10:00:00.000Z");
  });
  it("follows daylight saving time", () => {
    expect(zonedTimeToIso("2030-01-15T09:00", "America/New_York")).toBe("2030-01-15T14:00:00.000Z");
    expect(zonedTimeToIso("2030-07-15T09:00", "America/New_York")).toBe("2030-07-15T13:00:00.000Z");
  });
  it("falls back to UTC for an unknown zone and returns null for bad input", () => {
    expect(zonedTimeToIso("2099-01-01T10:00", "Mars/Base")).toBe("2099-01-01T10:00:00.000Z");
    for (const bad of ["", "2099-01-01", "2099-02-30T10:00", "2099-13-01T10:00", "2099-01-01T25:00", "nope"]) {
      expect(zonedTimeToIso(bad, "UTC")).toBeNull();
    }
  });
});
describe("isoToZonedLocal", () => {
  it("shows the wall-clock time in the zone", () => {
    expect(isoToZonedLocal("2099-01-01T04:30:00.000Z", "Asia/Kolkata")).toBe("2099-01-01T10:00");
    expect(isoToZonedLocal("2030-07-15T13:00:00.000Z", "America/New_York")).toBe("2030-07-15T09:00");
    expect(isoToZonedLocal("nope", "UTC")).toBe("");
  });
  it("is the inverse of zonedTimeToIso", () => {
    for (const zone of ["UTC", "Asia/Kolkata", "America/New_York", "Australia/Sydney"]) {
      expect(zonedTimeToIso(isoToZonedLocal("2031-03-09T12:15:00.000Z", zone), zone)).toBe("2031-03-09T12:15:00.000Z");
    }
  });
});
