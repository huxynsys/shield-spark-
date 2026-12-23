import "server-only";
import { SITE_FACTS } from "@/lib/site-facts";
import { formatEventDate } from "@/lib/format-date";
import { registrationStatus, statusLabel } from "@/lib/event-status";
import { getSiteTimeZone } from "@/lib/site-config";
import { getAchievements, getSiteSettings, getTeamMembers } from "@/server/services/content-service";
import { listUpcomingEvents } from "@/server/services/event-service";
import { EVENT_CATEGORY_LABELS, type EventRecord } from "@/types/event";
import { ACHIEVEMENT_KIND_LABELS, type Achievement, type SiteSettings, type TeamMember } from "@/types/content";
const MAX_EVENTS = 10;
const MAX_DESCRIPTION = 300;
const MAX_FIELD = 120;
const MAX_TEAM = 20;
const MAX_ACHIEVEMENTS = 10;
export const MAX_KNOWLEDGE_CHARS = 8000;
/** Admin text goes into the prompt as plain data: one line, no control characters, capped. */
export function oneLine(text: string, max: number): string {
  const flat = text.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}
export type KnowledgeInput = {
  events: EventRecord[] | null;
  team: TeamMember[];
  settings: SiteSettings;
  achievements: Achievement[];
  now: Date;
  timeZone: string;
};
function eventLines(events: EventRecord[] | null, now: Date, timeZone: string): string[] {
  if (events === null) return ["Event list is unavailable right now. Do not guess about events."];
  if (events.length === 0) return ["There are no upcoming events at the moment."];
  return events.slice(0, MAX_EVENTS).map((event, index) => {
    const status = statusLabel(registrationStatus(event, now));
    const parts = [
      `${index + 1}. ${oneLine(event.title, MAX_FIELD)} [${EVENT_CATEGORY_LABELS[event.category]}]`,
      `starts ${formatEventDate(event.startsAt, timeZone)}`,
      `platform: ${oneLine(event.platform, MAX_FIELD)}`,
      event.speaker ? `speaker: ${oneLine(event.speaker, MAX_FIELD)}` : null,
      event.isCollaborative && event.partnerName
        ? `run with ${oneLine(event.partnerName, MAX_FIELD)}; registration is on the partner's site, linked from the event page`
        : null,
      `registration closes ${formatEventDate(event.registrationDeadline, timeZone)}`,
      `status: ${status}`,
      `page: /events/${event.id}`,
      `about: ${oneLine(event.description, MAX_DESCRIPTION)}`,
    ];
    return parts.filter(Boolean).join("; ");
  });
}
/** A milestone as "label: value"; a shield, award or certificate as its kind, title, giver and date. */
function achievementLine(a: Achievement): string {
  if (a.kind === "milestone") return `${oneLine(a.label, MAX_FIELD)}: ${oneLine(a.value ?? "", MAX_FIELD)}`;
  const from = a.issuer ? ` from ${oneLine(a.issuer, MAX_FIELD)}` : "";
  const when = a.receivedOn ? ` (${a.receivedOn})` : "";
  return `${ACHIEVEMENT_KIND_LABELS[a.kind]}: ${oneLine(a.label, MAX_FIELD)}${from}${when}`;
}
/** Contact details that are set. Unset ones are left out, so the bot never invents them. */
function contactLines(settings: SiteSettings): string[] {
  const entries: [string, string | null][] = [
    ["Contact email", settings.contactEmail],
    ["LinkedIn", settings.linkedinUrl],
    ["Instagram", settings.instagramUrl],
    ["WhatsApp", settings.whatsappUrl],
  ];
  return entries.flatMap(([label, value]) => (value ? [`${label}: ${value}`] : []));
}
/**
 * The knowledge block the chatbot may answer from: fixed site facts plus live events, team, contact details and
 * achievements. Sections with no content are left out. The result never exceeds MAX_KNOWLEDGE_CHARS.
 */
export function buildKnowledge({ events, team, settings, achievements, now, timeZone }: KnowledgeInput): string {
  const sections: [string, string[]][] = [
    ["ABOUT SHIELDSPARK", [...SITE_FACTS]],
    [`UPCOMING EVENTS (times in ${timeZone})`, eventLines(events, now, timeZone)],
    ["TEAM", team.slice(0, MAX_TEAM).map((m) => `${oneLine(m.name, MAX_FIELD)}, ${oneLine(m.role, MAX_FIELD)}`)],
    ["CONTACT", contactLines(settings)],
    ["ACHIEVEMENTS", achievements.slice(0, MAX_ACHIEVEMENTS).map(achievementLine)],
  ];
  const text = sections
    .filter(([, lines]) => lines.length > 0)
    .map(([title, lines]) => `${title}\n${lines.map((line) => `- ${line}`).join("\n")}`)
    .join("\n\n");
  return text.length > MAX_KNOWLEDGE_CHARS ? `${text.slice(0, MAX_KNOWLEDGE_CHARS - 1)}…` : text;
}
/** Loads live content and builds the knowledge block. A failed event load is reported inside the block, not thrown. */
export async function getChatKnowledge(now: Date = new Date()): Promise<string> {
  const [events, team, settings, achievements] = await Promise.all([
    listUpcomingEvents({ limit: MAX_EVENTS }, now).then(
      (page) => page.events,
      () => {
        console.error("chat: could not load events.");
        return null;
      },
    ),
    getTeamMembers(),
    getSiteSettings(),
    getAchievements(),
  ]);
  return buildKnowledge({ events, team, settings, achievements, now, timeZone: getSiteTimeZone() });
}
