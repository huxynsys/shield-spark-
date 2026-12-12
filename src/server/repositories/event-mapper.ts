import type { EventRecord, EventType } from "@/types/event";

type StoredTimestamp = { toDate: () => Date };

/** An event document as stored in Firestore. Dates are Timestamps there. */
export type StoredEvent = {
  title: string;
  type: EventType;
  startsAt: StoredTimestamp;
  location: string;
  description: string;
  capacity: number;
  registeredCount: number;
  createdAt: StoredTimestamp;
  createdBy: string;
};

export function toEventRecord(id: string, data: StoredEvent): EventRecord {
  return {
    id,
    title: data.title,
    type: data.type,
    startsAt: data.startsAt.toDate().toISOString(),
    location: data.location,
    description: data.description,
    capacity: data.capacity,
    registeredCount: data.registeredCount,
    createdAt: data.createdAt.toDate().toISOString(),
    createdBy: data.createdBy,
  };
}
