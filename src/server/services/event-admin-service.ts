import "server-only";
import { createEventSchema } from "@/lib/schemas/event";
import { fieldErrors } from "@/server/field-errors";
import { findAllEvents, insertEvent } from "@/server/repositories/event-admin-repository";
import type { EventRecord } from "@/types/event";
import { checkBanner, discardBanner, storeBanner } from "./banner-service";
export type CreateEventOutcome =
  | { status: "created"; event: EventRecord }
  | { status: "invalid"; fieldErrors: Record<string, string> };
/**
 * Creates an event. Fields and banner are checked before anything is stored, and a banner whose event
 * could not be saved is removed again, so no orphan files pile up.
 */
export async function createEvent(fields: unknown, banner: File | null, adminId: string): Promise<CreateEventOutcome> {
  const parsed = createEventSchema.safeParse(fields);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  const checked = banner ? await checkBanner(banner) : null;
  if (checked && !checked.ok) errors.banner = checked.message;
  if (!parsed.success || Object.keys(errors).length > 0) return { status: "invalid", fieldErrors: errors };
  const stored = checked?.ok ? await storeBanner(checked) : null;
  try {
    const event = await insertEvent(parsed.data, stored?.url ?? parsed.data.bannerUrl ?? null, adminId);
    return { status: "created", event };
  } catch (error) {
    if (stored) await discardBanner(stored.path);
    throw error;
  }
}
export const ADMIN_EVENTS_PAGE_SIZE = 20;
export type AdminEventPage = { events: EventRecord[]; page: number; pageCount: number };
/** One page of all events for the admin list. A page number that is not a positive whole number counts as 1. */
export async function listEventsForAdmin(pageInput: unknown): Promise<AdminEventPage> {
  const parsed = Number(pageInput);
  const page = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10_000 ? parsed : 1;
  const { events, total } = await findAllEvents(ADMIN_EVENTS_PAGE_SIZE, (page - 1) * ADMIN_EVENTS_PAGE_SIZE);
  return { events, page, pageCount: Math.max(1, Math.ceil(total / ADMIN_EVENTS_PAGE_SIZE)) };
}
