/** True when the runtime knows this IANA time zone name (for example "Asia/Kolkata"). */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Formats a date for people, with the time zone named so nobody has to guess: "Thu 1 Jan 2099, 10:00 AM UTC".
 * An unknown time zone falls back to UTC. An invalid date gives an empty string.
 */
export function formatEventDate(iso: string, timeZone = "UTC"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")} ${part("year")}, ${part("hour")}:${part("minute")} ${part("dayPeriod").toUpperCase()} ${part("timeZoneName")}`;
}

/** Milliseconds that `timeZone` is ahead of UTC at the given moment. */
function zoneOffsetMs(timeZone: string, at: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(at));
  const n = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - Math.floor(at / 1000) * 1000;
}
const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
/**
 * Turns a "YYYY-MM-DDTHH:mm" wall-clock time in `timeZone` (what a datetime-local input gives) into a UTC ISO string.
 * Returns null for anything that is not a real date and time. Unknown time zones fall back to UTC.
 */
export function zonedTimeToIso(local: string, timeZone = "UTC"): string | null {
  const match = LOCAL_DATE_TIME.exec(local);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(asUtc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || check.getUTCHours() !== hour) return null;
  const zone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const first = asUtc - zoneOffsetMs(zone, asUtc);
  const second = asUtc - zoneOffsetMs(zone, first);
  return new Date(second).toISOString();
}

/** The wall-clock time of an ISO moment in `timeZone`, as "YYYY-MM-DDTHH:mm" for a datetime-local input. Empty for an invalid date. */
export function isoToZonedLocal(iso: string, timeZone = "UTC"): string {
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return "";
  const zone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  return new Date(at + zoneOffsetMs(zone, at)).toISOString().slice(0, 16);
}
