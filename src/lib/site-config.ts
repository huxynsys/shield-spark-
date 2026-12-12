import { isValidTimeZone } from "./format-date";

/**
 * Time zone used to show event times. Set NEXT_PUBLIC_SITE_TIME_ZONE (for example "Asia/Kolkata").
 * Missing or unknown values fall back to UTC, and the zone is always printed next to the time.
 */
export function getSiteTimeZone(): string {
  const value = process.env.NEXT_PUBLIC_SITE_TIME_ZONE?.trim();
  return value && isValidTimeZone(value) ? value : "UTC";
}
