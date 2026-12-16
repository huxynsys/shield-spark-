import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteEventButton } from "@/components/features/admin/DeleteEventButton";
import { EventForm } from "@/components/features/admin/EventForm";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getEvent } from "@/server/services/event-service";
export const metadata: Metadata = { title: "Edit event" };
export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) notFound();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Edit event</h1>
      <div className="mt-6">
        <EventForm timeZone={getSiteTimeZone()} event={event} />
      </div>
      <section aria-labelledby="danger-zone" className="mt-12 border-t border-white/10 pt-8">
        <h2 id="danger-zone" className="mb-4 text-lg font-semibold">
          Delete this event
        </h2>
        <DeleteEventButton eventId={event.id} title={event.title} registeredCount={event.registeredCount} />
      </section>
    </main>
  );
}
