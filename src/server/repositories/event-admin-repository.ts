import "server-only";
import type { CreateEventInput } from "@/lib/schemas/event";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import type { EventRecord } from "@/types/event";
import { EVENT_COLUMNS, toEventRecord, type EventRow } from "./event-mapper";
/** Inserts an event with the service-role client. The caller has already checked the admin and the input. */
export async function insertEvent(input: CreateEventInput, bannerUrl: string | null, createdBy: string): Promise<EventRecord> {
  const { data, error } = await getSupabaseAdmin()
    .from("events")
    .insert({
      title: input.title,
      category: input.category,
      description: input.description,
      starts_at: input.startsAt,
      platform: input.platform,
      speaker: input.speaker ?? null,
      banner_url: bannerUrl,
      registration_deadline: input.registrationDeadline,
      capacity: input.capacity,
      created_by: createdBy,
    })
    .select(EVENT_COLUMNS)
    .single();
  if (error || !data) throw new Error("Could not create the event.", { cause: error });
  return toEventRecord(data as unknown as EventRow);
}
