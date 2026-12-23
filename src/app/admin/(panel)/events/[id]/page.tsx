import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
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
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader title="Edit event" />
      <div className="mt-6">
        <EventForm timeZone={getSiteTimeZone()} event={event} />
      </div>
      <section aria-labelledby="danger-zone" className="mt-10 rounded-2xl border border-danger/30 p-5 sm:p-6">
        <h2 id="danger-zone" className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-danger">
          Delete this event
        </h2>
        <DeleteEventButton eventId={event.id} title={event.title} registeredCount={event.registeredCount} />
      </section>
    </main>
  );
}
