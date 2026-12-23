import type { EventRecord } from "@/types/event";

/** "partner": open, but people register on the partner organization's site. */
export type RegistrationState = "open" | "partner" | "full" | "closed" | "past";
export type RegistrationStatus = { state: RegistrationState; spotsLeft: number };

type StatusInput = Pick<EventRecord, "startsAt" | "registrationDeadline" | "capacity" | "registeredCount" | "isCollaborative">;

/**
 * What to show about registration. This is for display only; the database function (task C3)
 * is what actually enforces these rules when someone registers.
 */
export function registrationStatus(event: StatusInput, now: Date = new Date()): RegistrationStatus {
  const spotsLeft = event.capacity === null ? 0 : Math.max(0, event.capacity - event.registeredCount);
  const time = now.getTime();
  if (new Date(event.startsAt).getTime() <= time) return { state: "past", spotsLeft };
  if (new Date(event.registrationDeadline).getTime() <= time) return { state: "closed", spotsLeft };
  if (event.isCollaborative) return { state: "partner", spotsLeft };
  if (spotsLeft === 0) return { state: "full", spotsLeft };
  return { state: "open", spotsLeft };
}

export function statusLabel({ state, spotsLeft }: RegistrationStatus): string {
  switch (state) {
    case "past":
      return "Past event";
    case "closed":
      return "Registration closed";
    case "full":
      return "Full";
    case "partner":
      return "Register on partner site";
    case "open":
      return spotsLeft === 1 ? "1 spot left" : `${spotsLeft} spots left`;
  }
}
