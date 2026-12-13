import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { EventDetails } from "@/components/features/EventDetails";
import { getSiteTimeZone } from "@/lib/site-config";
import { truncate } from "@/lib/text";
import { getEvent } from "@/server/services/event-service";

/** Spots left change as people register; refresh every minute. Registering will refresh it at once (task C5). */
export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

// The page and its metadata both need the event; cache() makes that one database read per request.
const loadEvent = cache(getEvent);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await loadEvent((await params).id);
  if (!event) return { title: "Event not found", robots: { index: false } };
  // Keep the whole title under 60 characters including the " | ShieldSpark" suffix.
  return { title: truncate(event.title, 45), description: truncate(event.description, 160) };
}

export default async function EventPage({ params }: Props) {
  const event = await loadEvent((await params).id);
  if (!event) notFound();
  return (
    <main className="flex flex-1 flex-col">
      <EventDetails event={event} timeZone={getSiteTimeZone()} />
    </main>
  );
}
