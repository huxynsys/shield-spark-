import type { EventCategory, EventRecord } from "@/types/event";

/** Columns the public site reads. created_by is left out on purpose. */
export const EVENT_COLUMNS =
  "id,title,category,description,starts_at,platform,speaker,banner_url,registration_deadline,capacity,registered_count,created_at";

/** An events row as Supabase returns it (snake_case, timestamps as strings). */
export type EventRow = {
  id: string;
  title: string;
  category: EventCategory;
  description: string;
  starts_at: string;
  platform: string;
  speaker: string | null;
  banner_url: string | null;
  registration_deadline: string;
  capacity: number;
  registered_count: number;
  created_at: string;
};

const toIso = (value: string) => new Date(value).toISOString();

export function toEventRecord(row: EventRow): EventRecord {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    startsAt: toIso(row.starts_at),
    platform: row.platform,
    speaker: row.speaker,
    bannerUrl: row.banner_url,
    registrationDeadline: toIso(row.registration_deadline),
    capacity: row.capacity,
    registeredCount: row.registered_count,
    createdAt: toIso(row.created_at),
  };
}
