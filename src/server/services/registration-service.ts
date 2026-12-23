import "server-only";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { registrationSchema, type RegistrationInput } from "@/lib/schemas/registration";
import { fieldErrors } from "@/server/field-errors";
import { registerForEvent as saveRegistration } from "@/server/repositories/registration-repository";
import type { RegisterOutcome } from "@/types/registration";

export type ParsedRegistration =
  | { ok: true; data: RegistrationInput }
  | { ok: false; fieldErrors: Record<string, string> };

/** Checks the form fields only. The route calls this first, so a typo does not use up a one-time Turnstile token. */
export function parseRegistration(input: unknown): ParsedRegistration {
  const parsed = registrationSchema.safeParse(input);
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, fieldErrors: fieldErrors(parsed.error) };
}

/**
 * Registers a person for an event. Validates first, so bad input never reaches the database.
 * A malformed event ID is treated as "not found", the same as an unknown one.
 */
export async function registerForEvent(eventId: string, input: unknown): Promise<RegisterOutcome> {
  if (!eventIdSchema.safeParse(eventId).success) return { status: "not_found", spotsLeft: 0 };

  const parsed = parseRegistration(input);
  if (!parsed.ok) return { status: "invalid", fieldErrors: parsed.fieldErrors };

  return saveRegistration({ eventId, ...parsed.data });
}
