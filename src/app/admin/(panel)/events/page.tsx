import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { registrationStatus } from "@/lib/event-status";
import { formatEventDate } from "@/lib/format-date";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listEventsForAdmin } from "@/server/services/event-admin-service";
import { EVENT_CATEGORY_LABELS } from "@/types/event";
export const metadata: Metadata = { title: "Events" };
export default async function AdminEventsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdminPage();
  const { page: pageParam } = await searchParams;
  const { events, page, pageCount } = await listEventsForAdmin(pageParam);
  const timeZone = getSiteTimeZone();
  const cell = "px-3 py-3 align-top";
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Events</h1>
        <Button href="/admin/events/new" className="w-full sm:w-auto">
          New event
        </Button>
      </div>
      {events.length === 0 ? (
        <p className="mt-8 text-muted">No events yet. Create the first one.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-176 text-left text-sm">
            <caption className="sr-only">All events, newest first</caption>
            <thead className="bg-surface text-muted">
              <tr>
                <th scope="col" className={cell}>Title</th>
                <th scope="col" className={cell}>Category</th>
                <th scope="col" className={cell}>Starts</th>
                <th scope="col" className={cell}>Registered</th>
                <th scope="col" className={cell}>Status</th>
                <th scope="col" className={cell}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {events.map((event) => (
                <tr key={event.id}>
                  <th scope="row" className={`${cell} font-semibold`}>
                    <Link href={`/events/${event.id}`} className="hover:text-primary-light">
                      {event.title}
                    </Link>
                  </th>
                  <td className={cell}>{EVENT_CATEGORY_LABELS[event.category]}</td>
                  <td className={cell}>
                    <time dateTime={event.startsAt}>{formatEventDate(event.startsAt, timeZone)}</time>
                  </td>
                  <td className={cell}>
                    {event.isCollaborative ? "Partner site" : `${event.registeredCount} / ${event.capacity}`}
                  </td>
                  <td className={cell}>{registrationStatus(event).state === "past" ? "Past" : "Upcoming"}</td>
                  <td className={cell}>
                    <Link href={`/admin/events/${event.id}`} aria-label={`Edit ${event.title}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-primary-light underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pageCount > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
          {page > 1 ? <Button href={`/admin/events?page=${page - 1}`} variant="secondary">Previous</Button> : <span />}
          <span className="text-sm text-muted">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? <Button href={`/admin/events?page=${page + 1}`} variant="secondary">Next</Button> : <span />}
        </nav>
      )}
    </main>
  );
}
