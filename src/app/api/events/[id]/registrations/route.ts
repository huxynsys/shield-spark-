import { revalidatePath } from "next/cache";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { errorJson, json, SERVER_ERROR } from "@/server/http";
import { guardPublicForm } from "@/server/public-form";
import { notify } from "@/server/notify/notify";
import { getEvent } from "@/server/services/event-service";
import { parseRegistration, registerForEvent } from "@/server/services/registration-service";
import type { RegistrationStatus } from "@/types/registration";

export const dynamic = "force-dynamic";

const REFUSALS: Record<Exclude<RegistrationStatus, "registered">, { status: number; message: string }> = {
  duplicate: { status: 409, message: "You are already registered for this event." },
  full: { status: 409, message: "Sorry, this event is full." },
  closed: { status: 409, message: "Registration for this event has closed." },
  past: { status: 409, message: "This event has already taken place." },
  not_found: { status: 404, message: "We could not find that event." },
};

/**
 * Registers someone for an event. Cheap checks run first and the database runs last:
 * same site, JSON body, form fields, rate limit, Turnstile, then the locked database transaction.
 * Fields are checked before Turnstile so a typo does not use up a one-time token.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!eventIdSchema.safeParse(id).success) return errorJson(404, "not_found", REFUSALS.not_found.message);

  const guarded = await guardPublicForm(request, {
    policy: "registration",
    parse: parseRegistration,
    unavailable: "Registration is temporarily unavailable. Please try again in a moment.",
  });
  if (!guarded.ok) return guarded.response;

  try {
    const outcome = await registerForEvent(id, guarded.data);
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    if (outcome.status !== "registered") {
      const { status, message } = REFUSALS[outcome.status];
      return errorJson(status, outcome.status, message, { spotsLeft: outcome.spotsLeft });
    }
    const event = await getEvent(id).catch(() => null);
    await notify({ kind: "registration", eventTitle: event?.title ?? "(unknown event)", ...guarded.data });
    // Spots left changed: refresh the pages that show it.
    revalidatePath(`/events/${id}`);
    revalidatePath("/events");
    revalidatePath("/");
    return json({ status: "registered", spotsLeft: outcome.spotsLeft }, 201);
  } catch {
    console.error("registration: could not save a registration.");
    return errorJson(500, "server_error", SERVER_ERROR);
  }
}
