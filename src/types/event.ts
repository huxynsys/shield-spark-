import type { ParticipantType } from "./registration";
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
  /** Null only for a collaborative event, which takes registrations on the partner's site. */
  capacity: number | null;
  registeredCount: number;
  /** True when people registering must give their CNIC. */
  collectCnic: boolean;
  /** Run with a partner organization. Registration happens at registrationUrl, not on this site. */
  isCollaborative: boolean;
  partnerName: string | null;
  registrationUrl: string | null;
  createdAt: string;
};

/** One registration as admins see it. The newer fields are null for people who registered before they existed. */
export type RegistrationRecord = {
  name: string;
  email: string;
  linkedinUrl: string | null;
  participantType: ParticipantType | null;
  organisation: string | null;
  cnic: string | null;
  createdAt: string;
};
