import "server-only";
import { z } from "zod";
import { getSupabaseAdmin } from "@/server/supabase/admin";
import { REGISTRATION_STATUSES, type RegistrationResult } from "@/types/registration";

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
