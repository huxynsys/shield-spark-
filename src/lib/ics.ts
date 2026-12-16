import { EVENT_CATEGORY_LABELS, type EventRecord } from "@/types/event";

/** Builds a calendar file (iCalendar, RFC 5545) for one event. Pure text work, so it is easy to test. */

const encoder = new TextEncoder();
const MAX_LINE_OCTETS = 75;

/**
 * Escapes a TEXT value. Backslash, semicolon and comma get a backslash, line breaks become \n, and other
 * control characters are dropped, so event text can never end a line or start a new property.
 */
export function escapeText(value: string): string {
  return value
    .replace(/\r\n|\r|\u2028|\u2029|\u0085/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[\p{Cc}]/gu, (char) => (char === "\n" ? char : ""))
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Folds a line so no line is longer than 75 octets (bytes), as the format requires. Continuation lines
 * start with one space. It counts UTF-8 bytes and never splits a character.
 */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let octets = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (octets + size > MAX_LINE_OCTETS) {
      parts.push(current);
      current = " ";
      octets = 1;
    }
    current += char;
    octets += size;
  }
  parts.push(current);
  return parts.join("\r\n");
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** A UTC date-time such as 20991231T235959Z. */
export function formatUtc(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new Error("Invalid date.");
  return `${pad(date.getUTCFullYear(), 4)}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

/** A safe file name from an event title: letters, digits and hyphens only, so it cannot break a header. */
export function calendarFilename(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[^\u0020-\u007E]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
  return `shieldspark-${slug || "event"}.ics`;
}

type CalendarInput = {
  event: EventRecord;
  /** The public address of the event page. Must be a plain URL. */
  url: string;
  /** The site's host name, used to make the event ID globally unique. */
  host: string;
  now?: Date;
  /** Events have no end time yet, so the calendar shows a block of this length. */
  durationMinutes?: number;
};

const duration = (minutes: number) => (minutes % 60 === 0 ? `PT${minutes / 60}H` : `PT${minutes}M`);

export function buildEventCalendar({ event, url, host, now = new Date(), durationMinutes = 60 }: CalendarInput): string {
  const uid = `${event.id.replace(/[^a-zA-Z0-9-]/g, "")}@${host.replace(/[^a-zA-Z0-9.-]/g, "") || "shieldspark.local"}`;
  const description = [
    event.description,
    ...(event.speaker ? [`Speaker: ${event.speaker}`] : []),
    `Details and registration: ${url}`,
  ].join("\n\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ShieldSpark//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatUtc(now)}`,
    `DTSTART:${formatUtc(new Date(event.startsAt))}`,
    `DURATION:${duration(durationMinutes)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(event.platform)}`,
    `CATEGORIES:${escapeText(EVENT_CATEGORY_LABELS[event.category])}`,
    `URL:${url.replace(/[\u0000-\u001F\u007F\s]/g, "")}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
