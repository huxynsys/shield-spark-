import type { Metadata } from "next";
import { AdminPageHeader, AdminTable, EmptyState } from "@/components/features/admin/AdminPage";
import { AdminIcon } from "@/components/features/admin/AdminIcon";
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
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader
        title="Events"
        description="Every event, newest first. The title opens its public page."
        actions={
          <Button href="/admin/events/new" className="w-full gap-2 sm:w-auto">
            <AdminIcon name="plus" className="size-4" />
            New event
          </Button>
        }
      />
      {events.length === 0 ? (
        <EmptyState icon="calendar" title="No events yet" action={<Button href="/admin/events/new">Create an event</Button>}>
          Create the first one so students can find it and register.
        </EmptyState>
      ) : (
        <AdminTable>
          <table className="w-full min-w-176 text-left text-sm">
            <caption className="sr-only">All events, newest first</caption>
            <thead>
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
                  <td className={`${cell} tabular-nums`}>
                    {event.isCollaborative ? "Partner site" : `${event.registeredCount} / ${event.capacity}`}
                  </td>
                  <td className={cell}>
                    {registrationStatus(event).state === "past" ? (
                      <span className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-muted">Past</span>
                    ) : (
                      <span className="rounded-full border border-success/40 px-2.5 py-1 text-xs font-semibold text-success">Upcoming</span>
                    )}
                  </td>
                  <td className={cell}>
                    <Link href={`/admin/events/${event.id}`} aria-label={`Edit ${event.title}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-primary-light underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTable>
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
