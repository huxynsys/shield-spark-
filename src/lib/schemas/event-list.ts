import { z } from "zod";

export const EVENTS_PAGE_SIZE = 6;
export const EVENTS_MAX_PAGE_SIZE = 50;

/** Query for the public event list. Shared by the page and the API. */
export const eventListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(EVENTS_MAX_PAGE_SIZE).default(EVENTS_PAGE_SIZE),
  cursor: z.string().max(300).optional(),
});

/** Event IDs are UUIDs (Postgres gen_random_uuid). Anything else is rejected before a database call. */
export const eventIdSchema = z.uuid();

export type EventListQuery = z.infer<typeof eventListQuerySchema>;
