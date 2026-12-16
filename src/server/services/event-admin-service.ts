import "server-only";
import { createEventSchema } from "@/lib/schemas/event";
import { fieldErrors } from "@/server/field-errors";
import { insertEvent } from "@/server/repositories/event-admin-repository";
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
