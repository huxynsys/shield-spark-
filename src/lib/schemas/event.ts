import { z } from "zod";
import { EVENT_CATEGORIES } from "@/types/event";
import { httpsUrl, multiLineText, optional, singleLineText } from "./shared";

export const EVENT_LIMITS = {
  title: { min: 3, max: 100 },
  platform: { min: 2, max: 120 },
  speaker: { min: 2, max: 120 },
  description: { min: 10, max: 2000 },
  capacity: { min: 1, max: 10000 },
  partnerName: { min: 2, max: 120 },
} as const;

const dateTime = (label: string) => z.iso.datetime({ offset: true, error: `Enter a valid ${label} with date and time.` });
const futureDateTime = (label: string) =>
  dateTime(label).refine((value) => new Date(value).getTime() > Date.now(), `Choose a ${label} in the future.`);
const DEADLINE_RULE = {
  path: ["registrationDeadline"],
  message: "Registration must close before or when the event starts.",
};
/** The fields shared by creating and editing. Dates differ: new events must be in the future, edited ones may be past. */
const eventFields = (date: (label: string) => z.ZodType<string>) => ({
  title: singleLineText("Title", EVENT_LIMITS.title.min, EVENT_LIMITS.title.max),
  category: z.enum(EVENT_CATEGORIES, "Choose webinar, CTF or workshop."),
  description: multiLineText("Description", EVENT_LIMITS.description.min, EVENT_LIMITS.description.max),
  startsAt: date("start time"),
  platform: singleLineText("Platform", EVENT_LIMITS.platform.min, EVENT_LIMITS.platform.max),
  speaker: optional(singleLineText("Speaker", EVENT_LIMITS.speaker.min, EVENT_LIMITS.speaker.max)),
  bannerUrl: optional(httpsUrl("Banner link")),
  registrationDeadline: date("registration deadline"),
  capacity: optional(
    z
      .number("Capacity must be a number.")
      .int("Capacity must be a whole number.")
      .min(EVENT_LIMITS.capacity.min, `Capacity must be at least ${EVENT_LIMITS.capacity.min}.`)
      .max(EVENT_LIMITS.capacity.max, `Capacity must be at most ${EVENT_LIMITS.capacity.max}.`),
  ),
  /** Ask people registering for their CNIC. Off unless the admin turns it on. */
  collectCnic: z.boolean("Choose whether to ask for a CNIC.").default(false),
  /** Run with a partner. People register on the partner's site, so there is no capacity here. */
  isCollaborative: z.boolean("Choose whether this is a collaborative event.").default(false),
  partnerName: optional(singleLineText("Partner organization", EVENT_LIMITS.partnerName.min, EVENT_LIMITS.partnerName.max)),
  registrationUrl: optional(httpsUrl("Registration link")),
});
type EventFields = z.infer<z.ZodObject<ReturnType<typeof eventFields>>>;
/** A collaborative event needs the partner and the link; any other event needs a capacity. */
function collaborationRule(event: EventFields, ctx: z.RefinementCtx) {
  const missing = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (event.isCollaborative) {
    if (!event.partnerName) missing("partnerName", "Enter the partner organization's name.");
    if (!event.registrationUrl) missing("registrationUrl", "Enter the partner's registration link, starting with https://.");
  } else if (event.capacity === undefined) {
    missing("capacity", "Enter the capacity.");
  }
}
/** Keeps only the fields that apply: no capacity for a collaborative event, no partner details otherwise. */
const keepRelevant = ({ partnerName, registrationUrl, capacity, ...event }: EventFields) =>
  event.isCollaborative
    ? { ...event, collectCnic: false, partnerName: partnerName ?? null, registrationUrl: registrationUrl ?? null, capacity: null }
    : { ...event, partnerName: null, registrationUrl: null, capacity: capacity ?? null };
/**
 * Input for creating an event. Unknown keys are rejected so clients cannot set server fields.
 * Blank optional fields (speaker, bannerUrl, capacity, partner details) count as not given.
 */
export const createEventSchema = z
  .strictObject(eventFields(futureDateTime))
  .refine((event) => new Date(event.registrationDeadline) <= new Date(event.startsAt), DEADLINE_RULE)
  .superRefine(collaborationRule)
  .transform(keepRelevant);
/** Input for editing an event. Same fields, but dates may be in the past so a finished event can still be corrected. */
export const updateEventSchema = z
  .strictObject(eventFields(dateTime))
  .refine((event) => new Date(event.registrationDeadline) <= new Date(event.startsAt), DEADLINE_RULE)
  .superRefine(collaborationRule)
  .transform(keepRelevant);
export type CreateEventInput = z.infer<typeof createEventSchema>;
