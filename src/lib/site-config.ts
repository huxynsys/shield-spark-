import { isValidTimeZone } from "./format-date";

/**
 * Time zone used to show event times. Set NEXT_PUBLIC_SITE_TIME_ZONE (for example "Asia/Kolkata").
 * Missing or unknown values fall back to UTC, and the zone is always printed next to the time.
 */
export function getSiteTimeZone(): string {
  const value = process.env.NEXT_PUBLIC_SITE_TIME_ZONE?.trim();
  return value && isValidTimeZone(value) ? value : "UTC";
}

/** Public address of the site (no trailing slash), for canonical links, the sitemap and structured data. */
export function getSiteUrl(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").origin;
  } catch {
    return "http://localhost:3000";
  }
}
