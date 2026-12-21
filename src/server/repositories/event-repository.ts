import "server-only";
import { getSupabasePublic } from "@/server/supabase/public";
import type { EventCategory, EventRecord } from "@/types/event";
import { EVENT_COLUMNS, eventRowSchema, toEventRecord } from "./event-mapper";
import { parseRow, parseRows } from "./row-parsing";

/** Position in the list: the last event shown. Paging continues after it. */
export type EventCursor = { startsAt: string; id: string };

type PageParams = { now: Date; limit: number; after?: EventCursor; category?: EventCategory };

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Keyset filter: rows after the cursor by (starts_at, id). The values go into a filter string,
 * so they are checked against strict patterns first. Anything else is refused.
 */
function afterCursor(cursor: EventCursor, op: "gt" | "lt"): string {
  if (!ISO_UTC.test(cursor.startsAt) || !UUID.test(cursor.id)) throw new Error("Invalid cursor.");
  const { startsAt, id } = cursor;
  return `starts_at.${op}.${startsAt},and(starts_at.eq.${startsAt},id.${op}.${id})`;
}

function failed(error: unknown): never {
  throw new Error("Could not load events.", { cause: error });
}

/** Upcoming events, soonest first. Ordered by start time then ID so paging is stable. */
export async function findUpcomingEvents({ now, limit, after, category }: PageParams): Promise<EventRecord[]> {
  let query = getSupabasePublic()
    .from("events")
    .select(EVENT_COLUMNS)
    .gte("starts_at", now.toISOString())
    .order("starts_at", { ascending: true })
    .order("id", { ascending: true });
  if (category) query = query.eq("category", category);
  if (after) query = query.or(afterCursor(after, "gt"));

  const { data, error } = await query.limit(limit);
  if (error || !data) failed(error);
  return parseRows(eventRowSchema, data, "events").map(toEventRecord);
}

/** Past events, most recent first. */
export async function findPastEvents({ now, limit, after, category }: PageParams): Promise<EventRecord[]> {
  let query = getSupabasePublic()
    .from("events")
    .select(EVENT_COLUMNS)
    .lt("starts_at", now.toISOString())
    .order("starts_at", { ascending: false })
    .order("id", { ascending: false });
  if (category) query = query.eq("category", category);
  if (after) query = query.or(afterCursor(after, "lt"));

  const { data, error } = await query.limit(limit);
  if (error || !data) failed(error);
  return parseRows(eventRowSchema, data, "events").map(toEventRecord);
}

/** One event by ID, or null when it does not exist. The caller validates the ID first. */
export async function findEventById(id: string): Promise<EventRecord | null> {
  const { data, error } = await getSupabasePublic().from("events").select(EVENT_COLUMNS).eq("id", id).maybeSingle();
  if (error) failed(error);
  return data ? toEventRecord(parseRow(eventRowSchema, data, "event")) : null;
}
