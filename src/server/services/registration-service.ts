import "server-only";
import type { ZodError } from "zod";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { registrationSchema } from "@/lib/schemas/registration";
import { registerForEvent as saveRegistration } from "@/server/repositories/registration-repository";
import type { RegisterOutcome } from "@/types/registration";

/** The first message for each field. Problems with the form as a whole (such as unknown fields) go under "form". */
function fieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = typeof issue.path[0] === "string" ? issue.path[0] : "form";
    errors[field] ??= field === "form" ? "Something is wrong with the form. Please reload the page and try again." : issue.message;
  }
  return errors;
}

export type ParsedRegistration =
  | { ok: true; data: { name: string; email: string } }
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
