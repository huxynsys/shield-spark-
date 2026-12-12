import { describe, expect, it } from "vitest";
import { formatEventDate, isValidTimeZone } from "./format-date";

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
