import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { getSiteTimeZone } from "@/lib/site-config";
import { listUpcomingEvents } from "@/server/services/event-service";
import type { EventRecord } from "@/types/event";
import { EventCard } from "./EventCard";

const FEATURED_COUNT = 3;

/** The next few events for the home page. A database problem shows a short message, never a broken page. */
export async function FeaturedEvents() {
  let events: EventRecord[] | null = null;
  try {
    events = (await listUpcomingEvents({ limit: FEATURED_COUNT })).events;
  } catch {
    console.error("home: could not load upcoming events.");
  }
  const timeZone = getSiteTimeZone();

  return (
    <Section id="events" title="Upcoming Events">
      {events === null ? (
        <p className="text-muted">
          We could not load events right now. Try the <Link href="/events" className="text-primary-light underline underline-offset-4">Events page</Link> in a few minutes, or{" "}
          <Link href="/contact" className="text-primary-light underline underline-offset-4">contact us</Link>.
        </p>
      ) : events.length === 0 ? (
        <p className="text-muted">
          No upcoming events yet. Check back soon, or <Link href="/contact" className="text-primary-light underline underline-offset-4">get in touch</Link> to hear first.
        </p>
      ) : (
        <ul className={events.length === 1 ? "max-w-4xl" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"}>
          {events.map((event) => (
            <li key={event.id} className="flex">
              <EventCard event={event} timeZone={timeZone} wide={events.length === 1} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8">
        <Button href="/events" variant="secondary" className="w-full sm:w-auto">
          See all events
        </Button>
      </div>
    </Section>
  );
}
