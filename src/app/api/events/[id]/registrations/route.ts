import { revalidatePath } from "next/cache";
import { eventIdSchema } from "@/lib/schemas/event-list";
import { clientIp } from "@/server/auth/client-ip";
import { isSameOrigin } from "@/server/auth/origin";
import { errorJson, json, readJsonBody } from "@/server/http";
import { checkRateLimit } from "@/server/services/rate-limit-service";
import { parseRegistration, registerForEvent } from "@/server/services/registration-service";
import { verifyTurnstile } from "@/server/services/turnstile-service";
import type { RegistrationStatus } from "@/types/registration";

export const dynamic = "force-dynamic";

const REFUSALS: Record<Exclude<RegistrationStatus, "registered">, { status: number; message: string }> = {
  duplicate: { status: 409, message: "You are already registered for this event." },
  full: { status: 409, message: "Sorry, this event is full." },
  closed: { status: 409, message: "Registration for this event has closed." },
  past: { status: 409, message: "This event has already taken place." },
  not_found: { status: 404, message: "We could not find that event." },
};

const SERVER_ERROR = "Something went wrong on our side. Please try again.";

/**
 * Registers someone for an event. Cheap checks run first and the database runs last:
 * same site, JSON body, form fields, rate limit, Turnstile, then the locked database transaction.
 * Fields are checked before Turnstile so a typo does not use up a one-time token.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!eventIdSchema.safeParse(id).success) return errorJson(404, "not_found", REFUSALS.not_found.message);

  if (!isSameOrigin(request)) return errorJson(403, "forbidden", "That request was not allowed.");

  const read = await readJsonBody(request);
  if (!read.ok) return read.response;

  const isObject = typeof read.body === "object" && read.body !== null && !Array.isArray(read.body);
  const { turnstileToken, ...fields } = isObject ? (read.body as Record<string, unknown>) : { turnstileToken: undefined };

  const parsed = parseRegistration(isObject ? fields : read.body);
  if (!parsed.ok) {
    return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: parsed.fieldErrors });
  }

  const ip = clientIp(request.headers);
  try {
    if (!(await checkRateLimit("registration", ip)).allowed) {
      return errorJson(429, "rate_limited", "Too many attempts. Please wait a few minutes and try again.");
    }
  } catch {
    console.error("registration: could not check the rate limit.");
    return errorJson(503, "unavailable", "Registration is temporarily unavailable. Please try again in a moment.");
  }

  const human = await verifyTurnstile(turnstileToken, ip);
  if (human === "failed") {
    return errorJson(400, "captcha_failed", "We could not confirm you are human. Please try the check again.");
  }
  if (human === "unavailable") {
    return errorJson(503, "captcha_unavailable", "The security check is unavailable right now. Please try again in a moment.");
  }

  try {
    const outcome = await registerForEvent(id, parsed.data);
    if (outcome.status === "invalid") {
      return errorJson(400, "invalid", "Please fix the highlighted fields.", { fieldErrors: outcome.fieldErrors });
    }
    if (outcome.status !== "registered") {
      const { status, message } = REFUSALS[outcome.status];
      return errorJson(status, outcome.status, message, { spotsLeft: outcome.spotsLeft });
    }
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
