import "server-only";
import { z } from "zod";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import type { RegistrationRecord } from "@/types/event";
import { REGISTRATION_STATUSES, type RegistrationResult } from "@/types/registration";
import { parseRows, timestamp } from "./row-parsing";

const resultSchema = z.object({ status: z.enum(REGISTRATION_STATUSES), spots_left: z.number().int().min(0) });

type RegisterParams = { eventId: string; name: string; email: string };

/**
 * Calls the register_for_event database function (migration 0004). It checks the deadline, capacity and
 * duplicates and saves the registration in one locked transaction. Inputs must already be validated.
 */
export async function registerForEvent({ eventId, name, email }: RegisterParams): Promise<RegistrationResult> {
  const { data, error } = await getSupabaseAdmin().rpc("register_for_event", {
    p_event_id: eventId,
    p_name: name,
    p_email: email,
  });
  const parsed = resultSchema.safeParse(data);
  if (error || !parsed.success) throw new Error("Could not register.", { cause: error ?? parsed.error });
  return { status: parsed.data.status, spotsLeft: parsed.data.spots_left };
}
const registrationRowSchema = z.object({ name: z.string(), email: z.string(), created_at: timestamp });
type RegistrationRow = z.infer<typeof registrationRowSchema>;
const toRecord = (row: RegistrationRow): RegistrationRecord => ({
  name: row.name,
  email: row.email,
  createdAt: new Date(row.created_at).toISOString(),
});
/** One page of an event's registrations, oldest first, plus the total. The caller checks the admin first. */
export async function findRegistrations(
  eventId: string,
  limit: number,
  offset: number,
): Promise<{ registrations: RegistrationRecord[]; total: number }> {
  const { data, count, error } = await getSupabaseAdmin()
    .from("registrations")
    .select("name,email,created_at", { count: "exact" })
    .eq("event_id", eventId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .range(offset, offset + limit - 1);
  if (error || !data) throw new Error("Could not load registrations.", { cause: error });
  return { registrations: parseRows(registrationRowSchema, data, "registrations").map(toRecord), total: count ?? data.length };
}
