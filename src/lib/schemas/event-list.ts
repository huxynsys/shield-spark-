import { z } from "zod";

export const EVENTS_PAGE_SIZE = 6;
export const EVENTS_MAX_PAGE_SIZE = 50;

/** Query for the public event list. Shared by the page and the API. */
export const eventListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(EVENTS_MAX_PAGE_SIZE).default(EVENTS_PAGE_SIZE),
  cursor: z.string().max(300).optional(),
});

/** Firestore auto IDs are letters and digits. Rejecting anything else stops path tricks like "a/b". */
export const eventIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

export type EventListQuery = z.infer<typeof eventListQuerySchema>;
