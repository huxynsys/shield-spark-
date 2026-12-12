import "server-only";
import { FieldPath, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/server/firebase/admin";
import type { EventRecord } from "@/types/event";
import { toEventRecord, type StoredEvent } from "./event-mapper";

const COLLECTION = "events";

export type EventCursor = { startsAt: string; id: string };

type FindUpcomingParams = { now: Date; limit: number; after?: EventCursor };

/** Upcoming events, soonest first. Ordered by start time then ID so paging is stable. */
export async function findUpcomingEvents({ now, limit, after }: FindUpcomingParams): Promise<EventRecord[]> {
  let query = getAdminDb()
    .collection(COLLECTION)
    .where("startsAt", ">=", Timestamp.fromDate(now))
    .orderBy("startsAt")
    .orderBy(FieldPath.documentId());
  if (after) query = query.startAfter(Timestamp.fromDate(new Date(after.startsAt)), after.id);

  const snapshot = await query.limit(limit).get();
  return snapshot.docs.map((doc) => toEventRecord(doc.id, doc.data() as StoredEvent));
}

export async function findEventById(id: string): Promise<EventRecord | null> {
  const doc = await getAdminDb().collection(COLLECTION).doc(id).get();
  return doc.exists ? toEventRecord(doc.id, doc.data() as StoredEvent) : null;
}
