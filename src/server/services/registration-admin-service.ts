import "server-only";
import { toCsv } from "@/lib/csv";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { findEventById } from "@/server/repositories/event-repository";
import { findRegistrations } from "@/server/repositories/registration-repository";
import type { EventRecord, RegistrationRecord } from "@/types/event";
import { PARTICIPANT_TYPE_LABELS } from "@/types/registration";
export const REGISTRATIONS_PAGE_SIZE = 25;
const EXPORT_CHUNK = 1000;
export type RegistrationPage = { event: EventRecord; registrations: RegistrationRecord[]; page: number; pageCount: number; total: number };
async function knownEvent(eventId: string): Promise<EventRecord | null> {
  return eventIdSchema.safeParse(eventId).success ? findEventById(eventId) : null;
}
/** One page of an event's registrations, or null for a malformed or unknown event ID. */
export async function listRegistrations(eventId: string, pageInput: unknown): Promise<RegistrationPage | null> {
  const event = await knownEvent(eventId);
  if (!event) return null;
  const parsed = Number(pageInput);
  const page = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10_000 ? parsed : 1;
  const { registrations, total } = await findRegistrations(eventId, REGISTRATIONS_PAGE_SIZE, (page - 1) * REGISTRATIONS_PAGE_SIZE);
  return { event, registrations, page, pageCount: Math.max(1, Math.ceil(total / REGISTRATIONS_PAGE_SIZE)), total };
}
const CSV_HEADER = ["Name", "Email", "LinkedIn", "Student or professional", "University or organization", "CNIC", "Registered at (UTC)"];
const csvRow = (r: RegistrationRecord): string[] => [
  r.name,
  r.email,
  r.linkedinUrl ?? "",
  r.participantType ? PARTICIPANT_TYPE_LABELS[r.participantType] : "",
  r.organisation ?? "",
  r.cnic ?? "",
  r.createdAt,
];
/** Every registration of an event as CSV text, read in chunks so a large event does not hit the row limit. Null for an unknown event. */
export async function exportRegistrationsCsv(eventId: string): Promise<{ filename: string; csv: string } | null> {
  const event = await knownEvent(eventId);
  if (!event) return null;
  const rows: string[][] = [CSV_HEADER];
  for (let offset = 0; ; offset += EXPORT_CHUNK) {
    const { registrations, total } = await findRegistrations(eventId, EXPORT_CHUNK, offset);
    for (const r of registrations) rows.push(csvRow(r));
    if (registrations.length === 0 || offset + EXPORT_CHUNK >= total) break;
  }
  return { filename: `registrations-${event.id}.csv`, csv: toCsv(rows) };
}
