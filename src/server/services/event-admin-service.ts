import "server-only";
import { createEventSchema, updateEventSchema } from "@/lib/schemas/event";
import { fieldErrors } from "@/server/field-errors";
import { deleteEventRow, findAllEvents, insertEvent, updateEventRow } from "@/server/repositories/event-admin-repository";
import { findEventById } from "@/server/repositories/event-repository";
import type { EventRecord } from "@/types/event";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { checkBanner, discardBanner, ownBannerPath, storeBanner } from "./banner-service";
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

export type UpdateEventOutcome =
  | { status: "updated"; event: EventRecord }
  | { status: "invalid"; fieldErrors: Record<string, string> }
  | { status: "not_found" };
type BannerChange = { file: File | null; remove: boolean };
/**
 * Edits an event. A new banner replaces the old one, "remove" clears it. The old file is deleted only after
 * the event is saved, and a new file whose save failed is deleted again, so no orphan files pile up.
 * Capacity cannot drop below the people already registered (collaborative events have none).
 */
export async function updateEvent(id: string, fields: unknown, banner: BannerChange): Promise<UpdateEventOutcome> {
  if (!eventIdSchema.safeParse(id).success) return { status: "not_found" };
  const existing = await findEventById(id);
  if (!existing) return { status: "not_found" };
  const parsed = updateEventSchema.safeParse(fields);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  if (parsed.success && parsed.data.capacity !== null && parsed.data.capacity < existing.registeredCount) {
    errors.capacity = `Capacity cannot be lower than the ${existing.registeredCount} people already registered.`;
  }
  const checked = banner.file ? await checkBanner(banner.file) : null;
  if (checked && !checked.ok) errors.banner = checked.message;
  if (!parsed.success || Object.keys(errors).length > 0) return { status: "invalid", fieldErrors: errors };
  const stored = checked?.ok ? await storeBanner(checked) : null;
  const keptUrl = banner.remove ? null : (parsed.data.bannerUrl ?? existing.bannerUrl);
  try {
    const event = await updateEventRow(id, parsed.data, stored?.url ?? keptUrl);
    if (!event) {
      if (stored) await discardBanner(stored.path);
      return { status: "not_found" };
    }
    const oldPath = ownBannerPath(existing.bannerUrl);
    if (oldPath && event.bannerUrl !== existing.bannerUrl) await discardBanner(oldPath);
    return { status: "updated", event };
  } catch (error) {
    if (stored) await discardBanner(stored.path);
    throw error;
  }
}
/** Deletes an event, its registrations (cascade) and its stored banner. */
export async function deleteEvent(id: string): Promise<"deleted" | "not_found"> {
  if (!eventIdSchema.safeParse(id).success) return "not_found";
  const existing = await findEventById(id);
  if (!existing || !(await deleteEventRow(id))) return "not_found";
  const path = ownBannerPath(existing.bannerUrl);
  if (path) await discardBanner(path);
  return "deleted";
}
