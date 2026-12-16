import "server-only";
import { z } from "zod";
import { eventIdSchema, eventListQuerySchema } from "@/lib/schemas/event-list";
import { InvalidInputError } from "@/server/errors";
import {
  findEventById,
  findPastEvents,
  findUpcomingEvents,
  type EventCursor,
} from "@/server/repositories/event-repository";
import type { EventCategory, EventRecord } from "@/types/event";

export type EventPage = { events: EventRecord[]; nextCursor: string | null };

const cursorSchema = z.object({ startsAt: z.iso.datetime(), id: z.uuid() });

export const encodeCursor = (cursor: EventCursor): string =>
  Buffer.from(JSON.stringify(cursor)).toString("base64url");

function decodeCursor(value: string): EventCursor {
  try {
    return cursorSchema.parse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
  } catch {
    throw new InvalidInputError("Invalid page cursor.");
  }
}

type Finder = (params: { now: Date; limit: number; after?: EventCursor; category?: EventCategory }) => Promise<EventRecord[]>;

/** One page of events. Asks for one extra row to know whether another page exists. */
async function listPage(find: Finder, input: unknown, now: Date): Promise<EventPage> {
  const parsed = eventListQuerySchema.safeParse(input);
  if (!parsed.success) throw new InvalidInputError("Invalid event list query.");
  const { limit, cursor, category } = parsed.data;

  const rows = await find({ now, limit: limit + 1, after: cursor ? decodeCursor(cursor) : undefined, category });
  const events = rows.slice(0, limit);
  const last = events.at(-1);
  const hasMore = rows.length > limit && last !== undefined;

  return { events, nextCursor: hasMore ? encodeCursor({ startsAt: last.startsAt, id: last.id }) : null };
}

export const listUpcomingEvents = (input: unknown, now: Date = new Date()) => listPage(findUpcomingEvents, input, now);

export const listPastEvents = (input: unknown, now: Date = new Date()) => listPage(findPastEvents, input, now);

/** A single event, or null when the ID is malformed or no such event exists. */
export async function getEvent(id: string): Promise<EventRecord | null> {
  if (!eventIdSchema.safeParse(id).success) return null;
  return findEventById(id);
}
