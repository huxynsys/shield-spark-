import type { Metadata } from "next";
import { EventCategoryFilter } from "@/components/features/EventCategoryFilter";
import { EventList, type EventListResult } from "@/components/features/EventList";
import { Section } from "@/components/ui/Section";
import { pageMetadata } from "@/lib/page-metadata";
import { eventsHref } from "@/lib/events-url";
import { eventCategorySchema } from "@/lib/schemas/event-list";
import { getSiteTimeZone } from "@/lib/site-config";
import { InvalidInputError } from "@/server/errors";
import { listPastEvents, listUpcomingEvents, type EventPage } from "@/server/services/event-service";
import { EVENT_CATEGORY_PLURALS, type EventCategory } from "@/types/event";

type SearchParams = Promise<{ category?: string | string[]; upcoming?: string | string[]; past?: string | string[] }>;

const firstValue = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || undefined;

/** An unknown or repeated category in the address is ignored (the page shows all events), never an error. */
const categoryFrom = (value: string | string[] | undefined): EventCategory | undefined =>
  eventCategorySchema.safeParse(firstValue(value)).data;

/** Later pages and filtered views repeat the same kind of content, so search engines should index only the main page. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const variant = Boolean(firstValue(params.upcoming) || firstValue(params.past) || categoryFrom(params.category));
  return {
    ...pageMetadata(
      "Events",
      "Find upcoming ShieldSpark cybersecurity webinars, workshops and CTF competitions, and register. Past events are listed too.",
    ),
    ...(variant ? { robots: { index: false, follow: true } } : {}),
  };
}

type Loaded = { result: EventListResult; nextCursor: string | null; cursor: string | undefined };

/** Loads one page. A cursor that cannot be read (for example an edited link) falls back to the first page. */
async function load(
  list: (input: unknown) => Promise<EventPage>,
  cursor: string | undefined,
  category: EventCategory | undefined,
): Promise<Loaded> {
  try {
    const page = await list({ ...(cursor ? { cursor } : {}), ...(category ? { category } : {}) });
    return { result: { failed: false, events: page.events }, nextCursor: page.nextCursor, cursor };
  } catch (error) {
    if (error instanceof InvalidInputError && cursor) return load(list, undefined, category);
    console.error("events: could not load a page of events.");
    return { result: { failed: true }, nextCursor: null, cursor };
  }
}

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = categoryFrom(params.category);
  const [upcoming, past] = await Promise.all([
    load(listUpcomingEvents, firstValue(params.upcoming), category),
    load(listPastEvents, firstValue(params.past), category),
  ]);
  const timeZone = getSiteTimeZone();
  const plural = category ? EVENT_CATEGORY_PLURALS[category] : null;

  return (
    <main className="flex flex-1 flex-col">
      <header className="px-4 pb-8 pt-32 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-5xl">
            Events
          </h1>
          <p className="mt-4 max-w-3xl text-base text-muted sm:text-lg">
            Cybersecurity webinars, workshops and CTF competitions from the ShieldSpark community. Choose an event to read
            the details and register.
          </p>
          <EventCategoryFilter active={category} />
        </div>
      </header>

      <Section id="upcoming" title="Upcoming Events">
        <EventList
          result={upcoming.result}
          timeZone={timeZone}
          empty={
            plural
              ? { title: `No upcoming ${plural} yet.`, text: "Try another category, or choose All to see every event." }
              : { title: "No upcoming events yet.", text: "Check back soon, or follow our community links to hear first." }
          }
          nextHref={upcoming.nextCursor ? eventsHref({ category, upcoming: upcoming.nextCursor, past: past.cursor }, "upcoming") : null}
          firstHref={upcoming.cursor ? eventsHref({ category, past: past.cursor }, "upcoming") : null}
        />
      </Section>

      <Section id="past" title="Past Events">
        <EventList
          result={past.result}
          timeZone={timeZone}
          empty={
            plural
              ? { title: `No past ${plural} yet.` }
              : {
                  title: "No past events yet",
                  text: "Our previous events will be showcased here once we start organizing them.",
                }
          }
          nextHref={past.nextCursor ? eventsHref({ category, upcoming: upcoming.cursor, past: past.nextCursor }, "past") : null}
          firstHref={past.cursor ? eventsHref({ category, upcoming: upcoming.cursor }, "past") : null}
        />
      </Section>
    </main>
  );
}
