import "server-only";
import { eventIdSchema, eventListQuerySchema } from "@/lib/schemas/event-list";
import { InvalidInputError } from "@/server/errors";
import { findEventById, findUpcomingEvents, type EventCursor } from "@/server/repositories/event-repository";
import type { EventRecord } from "@/types/event";
import { z } from "zod";

export type EventPage = { events: EventRecord[]; nextCursor: string | null };

const cursorSchema = z.object({ startsAt: z.iso.datetime(), id: z.string().min(1).max(128) });

export const encodeCursor = (cursor: EventCursor): string =>
  Buffer.from(JSON.stringify(cursor)).toString("base64url");

function decodeCursor(value: string): EventCursor {
  try {
    return cursorSchema.parse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
  } catch {
    throw new InvalidInputError("Invalid page cursor.");
  }
}

/** One page of upcoming events. Asks for one extra row to know whether another page exists. */
export async function listUpcomingEvents(input: unknown, now: Date = new Date()): Promise<EventPage> {
  const parsed = eventListQuerySchema.safeParse(input);
  if (!parsed.success) throw new InvalidInputError("Invalid event list query.");
  const { limit, cursor } = parsed.data;

  const rows = await findUpcomingEvents({ now, limit: limit + 1, after: cursor ? decodeCursor(cursor) : undefined });
  const events = rows.slice(0, limit);
  const last = events.at(-1);
  const hasMore = rows.length > limit && last !== undefined;

  return { events, nextCursor: hasMore ? encodeCursor({ startsAt: last.startsAt, id: last.id }) : null };
}

/** A single event, or null when the ID is malformed or no such event exists. */
export async function getEvent(id: string): Promise<EventRecord | null> {
  if (!eventIdSchema.safeParse(id).success) return null;
  return findEventById(id);
}
