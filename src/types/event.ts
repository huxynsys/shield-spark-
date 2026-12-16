export const EVENT_CATEGORIES = ["webinar", "ctf", "workshop"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  webinar: "Webinar",
  ctf: "CTF",
  workshop: "Workshop",
};

/** Plain-language plurals for messages such as "No upcoming webinars yet." */
export const EVENT_CATEGORY_PLURALS: Record<EventCategory, string> = {
  webinar: "webinars",
  ctf: "CTF competitions",
  workshop: "workshops",
};

/** A public event. Dates are ISO 8601 strings so the shape is safe to send to the browser. Admin-only fields are not included. */
export type EventRecord = {
  id: string;
  title: string;
  category: EventCategory;
  description: string;
  startsAt: string;
  platform: string;
  speaker: string | null;
  bannerUrl: string | null;
  registrationDeadline: string;
  capacity: number;
  registeredCount: number;
  createdAt: string;
};

export type RegistrationRecord = {
  name: string;
  email: string;
  createdAt: string;
};
