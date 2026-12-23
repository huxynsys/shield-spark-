import { CategoryName } from "./CategoryName";
import Link from "next/link";
import { registrationStatus, statusLabel } from "@/lib/event-status";
import { formatEventDate } from "@/lib/format-date";
import type { EventRecord } from "@/types/event";
import { EventBanner } from "./EventBanner";

type EventCardProps = { event: EventRecord; timeZone: string; now?: Date; wide?: boolean };

/** One event in a list. The whole card is one link (the title), so it is easy to hit on a phone. */
export function EventCard({ event, timeZone, now, wide }: EventCardProps) {
  const status = registrationStatus(event, now);
  const open = status.state === "open" || status.state === "partner";

  return (
    <article className={`group relative flex w-full flex-col overflow-hidden ${wide ? "sm:flex-row" : ""} rounded-2xl border border-white/10 bg-surface transition-shadow has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary hover:shadow-[0_0_24px_var(--color-primary)]/20`}>
      <div className={wide ? "sm:w-1/2 sm:shrink-0" : ""}>
        <EventBanner event={event} sizes="(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="w-fit rounded-full border border-primary/40 px-3 py-1 text-xs font-semibold text-primary-light">
          <CategoryName category={event.category} />
        </p>
        <h3 className="text-balance text-lg font-semibold">
          <Link href={`/events/${event.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {event.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          <time dateTime={event.startsAt}>{formatEventDate(event.startsAt, timeZone)}</time>
        </p>
        <p className="text-sm text-muted">
          {event.platform}
          {event.speaker ? ` · ${event.speaker}` : ""}
        </p>
        {event.isCollaborative && event.partnerName && <p className="text-sm text-muted">With {event.partnerName}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2 text-sm">
          <span className={open ? "font-semibold text-success" : "text-muted"}>{statusLabel(status)}</span>
          <span aria-hidden="true" className="font-semibold text-primary-light">
            {open ? "Details & register →" : "View details →"}
          </span>
        </div>
      </div>
    </article>
  );
}
