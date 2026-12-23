import "server-only";
import type { CreateEventInput } from "@/lib/schemas/event";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import type { EventRecord } from "@/types/event";
import { EVENT_COLUMNS, eventRowSchema, toEventRecord } from "./event-mapper";
import { parseRow, parseRows } from "./row-parsing";
/** Inserts an event with the service-role client. The caller has already checked the admin and the input. */
export async function insertEvent(input: CreateEventInput, bannerUrl: string | null, createdBy: string): Promise<EventRecord> {
  const { data, error } = await getSupabaseAdmin()
    .from("events")
    .insert({ ...toRow(input, bannerUrl), created_by: createdBy })
    .select(EVENT_COLUMNS)
    .single();
  if (error || !data) throw new Error("Could not create the event.", { cause: error });
  return toEventRecord(parseRow(eventRowSchema, data, "event"));
}
/** One page of every event (past and upcoming), newest start first, plus the total. */
export async function findAllEvents(limit: number, offset: number): Promise<{ events: EventRecord[]; total: number }> {
  const { data, count, error } = await getSupabaseAdmin()
    .from("events")
    .select(EVENT_COLUMNS, { count: "exact" })
    .order("starts_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error || !data) throw new Error("Could not load events.", { cause: error });
  return { events: parseRows(eventRowSchema, data, "events").map(toEventRecord), total: count ?? data.length };
}
const toRow = (input: CreateEventInput, bannerUrl: string | null) => ({
  title: input.title,
  category: input.category,
  description: input.description,
  starts_at: input.startsAt,
  platform: input.platform,
  speaker: input.speaker ?? null,
  banner_url: bannerUrl,
  registration_deadline: input.registrationDeadline,
  capacity: input.capacity,
  collect_cnic: input.collectCnic,
  is_collaborative: input.isCollaborative,
  partner_name: input.partnerName,
  registration_url: input.registrationUrl,
});
/** Updates every editable column of an event. Returns null when no event has that ID. */
export async function updateEventRow(id: string, input: CreateEventInput, bannerUrl: string | null): Promise<EventRecord | null> {
  const { data, error } = await getSupabaseAdmin().from("events").update(toRow(input, bannerUrl)).eq("id", id).select(EVENT_COLUMNS).maybeSingle();
  if (error) throw new Error("Could not update the event.", { cause: error });
  return data ? toEventRecord(parseRow(eventRowSchema, data, "event")) : null;
}
/** Deletes an event. Its registrations go with it (ON DELETE CASCADE). Returns false when no event has that ID. */
export async function deleteEventRow(id: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().from("events").delete().eq("id", id).select("id");
  if (error) throw new Error("Could not delete the event.", { cause: error });
  return (data?.length ?? 0) > 0;
}
/** How many events have not started yet. */
export async function countUpcomingEvents(now: Date): Promise<number> {
  const { count, error } = await getSupabaseAdmin().from("events").select("id", { count: "exact", head: true }).gte("starts_at", now.toISOString());
  if (error || count === null) throw new Error("Could not count events.", { cause: error });
  return count;
}
