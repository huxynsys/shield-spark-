import { CategoryName } from "./CategoryName";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { registrationStatus, statusLabel } from "@/lib/event-status";
import { formatEventDate } from "@/lib/format-date";
import { isSafeHttpsUrl } from "@/lib/schemas/shared";
import type { EventRecord } from "@/types/event";
import { EventBanner } from "./EventBanner";
import { RegistrationForm } from "./RegistrationForm";

type EventDetailsProps = { event: EventRecord; timeZone: string; now?: Date };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-semibold">{children}</dd>
    </div>
  );
}

/** The whole event page body. The registration form (task C6) goes in the Register section. */
export function EventDetails({ event, timeZone, now }: EventDetailsProps) {
  const status = registrationStatus(event, now);
  const deadline = formatEventDate(event.registrationDeadline, timeZone);

  const registerNote = {
    open: `Registration is open until ${deadline}.`,
    partner: `${event.partnerName ?? "Our partner"} handles registration for this event. It is open until ${deadline}.`,
    full: "This event is full.",
    closed: `Registration closed on ${deadline}.`,
    past: "This event has already taken place.",
  }[status.state];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-28 sm:px-6">
      <Link href="/events" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-primary-light">
        <span aria-hidden="true">←</span>All events
      </Link>

      <div className="mt-2 max-h-72 overflow-hidden rounded-2xl border border-white/10 sm:max-h-96">
        <EventBanner event={event} sizes="(min-width: 1152px) 1152px, 100vw" width={1152} />
      </div>

      <p className="mt-6 w-fit rounded-full border border-primary/40 px-3 py-1 text-xs font-semibold text-primary-light">
        <CategoryName category={event.category} />
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{event.title}</h1>
      <p className="mt-2 text-muted">A ShieldSpark event for the student cybersecurity community.</p>
      {event.isCollaborative && event.partnerName && (
        <p className="mt-1 text-muted">
          In collaboration with <span className="font-semibold text-foreground">{event.partnerName}</span>
        </p>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="about-title" className="lg:col-span-2">
          <h2 id="about-title" className="font-display text-xl font-bold sm:text-2xl">
            About this event
          </h2>
          <p className="mt-4 whitespace-pre-line text-base text-muted sm:text-lg">{event.description}</p>
        </section>

        <section aria-labelledby="details-title" className="rounded-2xl border border-white/10 bg-surface p-6">
          <h2 id="details-title" className="font-display text-xl font-bold">
            Event details
          </h2>
          <dl className="mt-4 space-y-4">
            <Row label="When">
              <time dateTime={event.startsAt}>{formatEventDate(event.startsAt, timeZone)}</time>
            </Row>
            <Row label="Where">{event.platform}</Row>
            {event.speaker && <Row label="Speaker">{event.speaker}</Row>}
            {event.isCollaborative && event.partnerName && <Row label="Organized with">{event.partnerName}</Row>}
            <Row label="Registration closes">
              <time dateTime={event.registrationDeadline}>{deadline}</time>
            </Row>
            <Row label="Availability">{statusLabel(status)}</Row>
          </dl>
          {status.state !== "past" && (
            <Button href={`/api/events/${event.id}/calendar`} download variant="secondary" className="mt-6 w-full">
              Add to calendar
            </Button>
          )}
        </section>
      </div>

      <section id="register" aria-labelledby="register-title" className="mt-12 scroll-mt-24">
        <h2 id="register-title" className="font-display text-xl font-bold sm:text-2xl">
          Register
        </h2>
        <p className={`mt-4 ${status.state === "open" || status.state === "partner" ? "font-semibold text-success" : "text-muted"}`}>{registerNote}</p>
        {status.state === "partner" && event.registrationUrl && isSafeHttpsUrl(event.registrationUrl) && (
          <Button href={event.registrationUrl} external className="mt-4 w-full sm:w-auto sm:min-w-48">
            Register on partner site
          </Button>
        )}
        {status.state === "open" && (
          <RegistrationForm
            eventId={event.id}
            eventTitle={event.title}
            whenText={formatEventDate(event.startsAt, timeZone)}
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
            collectCnic={event.collectCnic}
          />
        )}
      </section>
    </div>
  );
}
