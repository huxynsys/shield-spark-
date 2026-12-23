import { z } from "zod";
import { EVENT_CATEGORIES, type EventRecord } from "@/types/event";
import { timestamp } from "./row-parsing";

/** Columns the public site reads. created_by is left out on purpose. */
export const EVENT_COLUMNS =
  "id,title,category,description,starts_at,platform,speaker,banner_url,registration_deadline,capacity,registered_count,collect_cnic,is_collaborative,partner_name,registration_url,created_at";

/** An events row as Supabase returns it (snake_case, timestamps as strings). Checked before use. */
export const eventRowSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  category: z.enum(EVENT_CATEGORIES),
  description: z.string(),
  starts_at: timestamp,
  platform: z.string(),
  speaker: z.string().nullable(),
  banner_url: z.string().nullable(),
  registration_deadline: timestamp,
  capacity: z.number().int().nonnegative().nullable(),
  registered_count: z.number().int().nonnegative(),
  collect_cnic: z.boolean(),
  is_collaborative: z.boolean(),
  partner_name: z.string().nullable(),
  registration_url: z.string().nullable(),
  created_at: timestamp,
});
export type EventRow = z.infer<typeof eventRowSchema>;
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
    collectCnic: row.collect_cnic,
    isCollaborative: row.is_collaborative,
    partnerName: row.partner_name,
    registrationUrl: row.registration_url,
    createdAt: toIso(row.created_at),
  };
}
