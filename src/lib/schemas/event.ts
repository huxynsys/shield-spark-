import { z } from "zod";
import { EVENT_CATEGORIES } from "@/types/event";
import { httpsUrl, multiLineText, optional, singleLineText } from "./shared";

export const EVENT_LIMITS = {
  title: { min: 3, max: 100 },
  platform: { min: 2, max: 120 },
  speaker: { min: 2, max: 120 },
  description: { min: 10, max: 2000 },
  capacity: { min: 1, max: 10000 },
} as const;

const futureDateTime = (label: string) =>
  z.iso
    .datetime({ offset: true, error: `Enter a valid ${label} with date and time.` })
    .refine((value) => new Date(value).getTime() > Date.now(), `Choose a ${label} in the future.`);

/**
 * Input for creating an event. Unknown keys are rejected so clients cannot set server fields.
 * Blank optional fields (speaker, bannerUrl) count as not given.
 */
export const createEventSchema = z
  .strictObject({
    title: singleLineText("Title", EVENT_LIMITS.title.min, EVENT_LIMITS.title.max),
    category: z.enum(EVENT_CATEGORIES, "Choose webinar, CTF or workshop."),
    description: multiLineText("Description", EVENT_LIMITS.description.min, EVENT_LIMITS.description.max),
    startsAt: futureDateTime("start time"),
    platform: singleLineText("Platform", EVENT_LIMITS.platform.min, EVENT_LIMITS.platform.max),
    speaker: optional(singleLineText("Speaker", EVENT_LIMITS.speaker.min, EVENT_LIMITS.speaker.max)),
    bannerUrl: optional(httpsUrl("Banner link")),
    registrationDeadline: futureDateTime("registration deadline"),
    capacity: z
      .number("Capacity must be a number.")
      .int("Capacity must be a whole number.")
      .min(EVENT_LIMITS.capacity.min, `Capacity must be at least ${EVENT_LIMITS.capacity.min}.`)
      .max(EVENT_LIMITS.capacity.max, `Capacity must be at most ${EVENT_LIMITS.capacity.max}.`),
  })
  .refine((event) => new Date(event.registrationDeadline) <= new Date(event.startsAt), {
    path: ["registrationDeadline"],
    message: "Registration must close before or when the event starts.",
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
