import { Button } from "@/components/ui/Button";
import type { EventRecord } from "@/types/event";
import { EventCard } from "./EventCard";

export type EventListResult = { failed: true } | { failed: false; events: EventRecord[] };

type EventListProps = {
  result: EventListResult;
  timeZone: string;
  /** What to say when there are no events at all. */
  empty: { title: string; text?: string };
  /** Where "More events" goes, or null on the last page. */
  nextHref: string | null;
  /** Where "Back to first page" goes, or null when already on the first page. */
  firstHref: string | null;
};

/** One page of events with its own empty, error and paging states. */
export function EventList({ result, timeZone, empty, nextHref, firstHref }: EventListProps) {
  if (result.failed) {
    return <p className="text-muted">We could not load events right now. Please try again in a few minutes.</p>;
  }

  if (result.events.length === 0) {
    return (
      <div className="max-w-2xl rounded-2xl border border-white/10 bg-surface p-6">
        {firstHref ? (
          <p className="text-muted">There are no more events on this page.</p>
        ) : (
          <>
            <p className="font-semibold">{empty.title}</p>
            {empty.text && <p className="mt-2 text-muted">{empty.text}</p>}
          </>
        )}
        {firstHref && (
          <div className="mt-4">
            <Button href={firstHref} variant="secondary" className="w-full sm:w-auto">
              Back to first page
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {result.events.map((event) => (
          <li key={event.id} className="flex">
            <EventCard event={event} timeZone={timeZone} />
          </li>
        ))}
      </ul>
      {(firstHref || nextHref) && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {firstHref && (
            <Button href={firstHref} variant="secondary" className="w-full sm:w-auto">
              Back to first page
            </Button>
          )}
          {nextHref && (
            <Button href={nextHref} variant="secondary" className="w-full sm:w-auto">
              More events
            </Button>
          )}
        </div>
      )}
    </>
  );
}
