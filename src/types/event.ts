export const EVENT_TYPES = ["webinar", "ctf", "workshop"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  webinar: "Webinar",
  ctf: "CTF",
  workshop: "Workshop",
};

/** An event as stored. Dates are ISO 8601 strings so the shape is safe to send to the browser. */
export type EventRecord = {
  id: string;
  title: string;
  type: EventType;
  startsAt: string;
  location: string;
  description: string;
  capacity: number;
  registeredCount: number;
  createdAt: string;
  createdBy: string;
};

export type RegistrationRecord = {
  name: string;
  email: string;
  createdAt: string;
};
