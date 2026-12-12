import Image from "next/image";
import Link from "next/link";
import { isOwnStorageImage } from "@/lib/event-banner";
import { registrationStatus, statusLabel } from "@/lib/event-status";
import { formatEventDate } from "@/lib/format-date";
import { EVENT_CATEGORY_LABELS, type EventRecord } from "@/types/event";

type EventCardProps = { event: EventRecord; timeZone: string; now?: Date };

/** Used when an event has no uploaded banner: a plain panel with the category name. No image to load. */
function DefaultBanner({ label }: { label: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex aspect-video w-full items-center justify-center bg-linear-to-br from-surface to-surface-deep"
    >
      <span className="font-display text-3xl font-bold text-primary/40">{label}</span>
    </div>
  );
}

/** One event in a list. The whole card is one link (the title), so it is easy to hit on a phone. */
export function EventCard({ event, timeZone, now }: EventCardProps) {
  const status = registrationStatus(event, now);
  const category = EVENT_CATEGORY_LABELS[event.category];
  const showBanner = isOwnStorageImage(event.bannerUrl, process.env.NEXT_PUBLIC_SUPABASE_URL);

  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface transition-shadow focus-within:shadow-[0_0_24px_var(--color-primary)]/20 hover:shadow-[0_0_24px_var(--color-primary)]/20">
      {showBanner && event.bannerUrl ? (
        <Image
          src={event.bannerUrl}
          alt={`${event.title} banner`}
          width={640}
          height={360}
          sizes="(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw"
          className="aspect-video w-full object-cover"
        />
      ) : (
        <DefaultBanner label={category} />
      )}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="w-fit rounded-full border border-primary/40 px-3 py-1 text-xs font-semibold text-primary-light">
          {category}
        </p>
        <h3 className="text-lg font-semibold">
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
        <div className="mt-auto flex items-center justify-between gap-3 pt-2 text-sm">
          <span className={status.state === "open" ? "font-semibold text-success" : "text-muted"}>{statusLabel(status)}</span>
          <span aria-hidden="true" className="font-semibold text-primary-light">
            {status.state === "open" ? "Register →" : "View details →"}
          </span>
        </div>
      </div>
    </article>
  );
}
