import { z } from "zod";
import { EVENT_TYPES } from "@/types/event";

export const EVENT_LIMITS = {
  title: { min: 3, max: 100 },
  location: { min: 2, max: 120 },
  description: { min: 10, max: 2000 },
  capacity: { min: 1, max: 10000 },
} as const;

/** No control characters (they can break logs and layouts). Invisible letters used in some scripts stay allowed. */
export const SINGLE_LINE = /^[^\p{Cc}]*$/u;
const NO_CONTROL_EXCEPT_NEWLINE = /^(?:[^\p{Cc}]|[\n\r\t])*$/u;

const singleLine = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .regex(SINGLE_LINE, `${label} contains characters that are not allowed.`);

/** Input for creating an event. Unknown keys are rejected so clients cannot set server fields. */
export const createEventSchema = z.strictObject({
  title: singleLine("Title", EVENT_LIMITS.title.min, EVENT_LIMITS.title.max),
  type: z.enum(EVENT_TYPES, "Choose webinar, CTF or workshop."),
  startsAt: z.iso
    .datetime({ offset: true, error: "Enter a valid date and time." })
    .refine((value) => new Date(value).getTime() > Date.now(), "Choose a date in the future."),
  location: singleLine("Location", EVENT_LIMITS.location.min, EVENT_LIMITS.location.max),
  description: z
    .string()
    .trim()
    .min(EVENT_LIMITS.description.min, `Description must be at least ${EVENT_LIMITS.description.min} characters.`)
    .max(EVENT_LIMITS.description.max, `Description must be at most ${EVENT_LIMITS.description.max} characters.`)
    .regex(NO_CONTROL_EXCEPT_NEWLINE, "Description contains characters that are not allowed."),
  capacity: z
    .number("Capacity must be a number.")
    .int("Capacity must be a whole number.")
    .min(EVENT_LIMITS.capacity.min, `Capacity must be at least ${EVENT_LIMITS.capacity.min}.`)
    .max(EVENT_LIMITS.capacity.max, `Capacity must be at most ${EVENT_LIMITS.capacity.max}.`),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
