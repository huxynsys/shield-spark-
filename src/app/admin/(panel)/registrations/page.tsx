import type { Metadata } from "next";
import { AdminPageHeader, AdminTable, EmptyState } from "@/components/features/admin/AdminPage";
import { AdminIcon } from "@/components/features/admin/AdminIcon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { formatEventDate } from "@/lib/format-date";
import { isSafeHttpsUrl } from "@/lib/schemas/shared";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listEventsForAdmin } from "@/server/services/event-admin-service";
import { listRegistrations } from "@/server/services/registration-admin-service";
import { PARTICIPANT_TYPE_LABELS } from "@/types/registration";
export const metadata: Metadata = { title: "Registrations" };
type SearchParams = Promise<{ event?: string; page?: string }>;
function Pager({ page, pageCount, href }: { page: number; pageCount: number; href: (page: number) => string }) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Button href={href(page - 1)} variant="secondary">
          Previous
        </Button>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Button href={href(page + 1)} variant="secondary">
          Next
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
export default async function AdminRegistrationsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPage();
  const { event: eventId, page: pageParam } = await searchParams;
  const timeZone = getSiteTimeZone();
  if (!eventId) {
    const { events, page, pageCount } = await listEventsForAdmin(pageParam);
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <AdminPageHeader title="Registrations" description="Choose an event to see who registered and export the list." />
        {events.length === 0 ? (
          <EmptyState icon="registrations" title="No events yet." action={<Button href="/admin/events/new">Create an event</Button>}>
            Registrations appear here once an event is published.
          </EmptyState>
        ) : (
          <ul className="mt-6 space-y-3">
            {events.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/admin/registrations?event=${e.id}`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-surface/30 px-5 py-4 transition-colors duration-150 hover:border-primary/60 hover:bg-surface/60"
                >
                  <span className="font-semibold">{e.title}</span>
                  <span className="text-sm text-muted">
                    <time dateTime={e.startsAt}>{formatEventDate(e.startsAt, timeZone)}</time> · {e.isCollaborative ? "Partner site" : `${e.registeredCount} / ${e.capacity}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pager page={page} pageCount={pageCount} href={(n) => `/admin/registrations?page=${n}`} />
      </main>
    );
  }
  const result = await listRegistrations(eventId, pageParam);
  if (!result) notFound();
  const { event, registrations, page, pageCount, total } = result;
  const cell = "px-3 py-3 align-top";
  const showCnic = event.collectCnic || registrations.some((r) => r.cnic);
  const blank = <span className="text-muted">Not given</span>;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/admin/registrations" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-foreground">
        <AdminIcon name="arrow" className="size-4 rotate-180" />
        All events
      </Link>
      <AdminPageHeader
        title={event.title}
        description={
          <>
            <time dateTime={event.startsAt}>{formatEventDate(event.startsAt, timeZone)}</time> ·{" "}
            {event.isCollaborative ? `Registration is on ${event.partnerName ?? "the partner"}'s site` : `${total} of ${event.capacity} spots taken`}
          </>
        }
        actions={
          total > 0 && (
            <Button href={`/api/admin/events/${event.id}/registrations`} download className="w-full gap-2 sm:w-auto">
              <AdminIcon name="download" className="size-4" />
              Export CSV
            </Button>
          )
        }
      />
      {total === 0 ? (
        <EmptyState icon="registrations" title="No one has registered yet.">
          {event.isCollaborative ? "People register for this event on the partner's site." : "New registrations appear here as soon as they are saved."}
        </EmptyState>
      ) : (
        <AdminTable>
          <table className="w-full min-w-200 text-left text-sm">
            <caption className="sr-only">Registrations for {event.title}</caption>
            <thead>
              <tr>
                <th scope="col" className={cell}>
                  Name
                </th>
                <th scope="col" className={cell}>
                  Email
                </th>
                <th scope="col" className={cell}>
                  Type
                </th>
                <th scope="col" className={cell}>
                  University or organization
                </th>
                <th scope="col" className={cell}>
                  LinkedIn
                </th>
                {showCnic && (
                  <th scope="col" className={cell}>
                    CNIC
                  </th>
                )}
                <th scope="col" className={cell}>
                  Registered
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {registrations.map((r) => (
                <tr key={`${r.email}-${r.createdAt}`}>
                  <th scope="row" className={`${cell} font-semibold`}>
                    {r.name}
                  </th>
                  <td className={`${cell} break-all`}>{r.email}</td>
                  <td className={cell}>{r.participantType ? PARTICIPANT_TYPE_LABELS[r.participantType] : blank}</td>
                  <td className={cell}>{r.organisation ?? blank}</td>
                  <td className={cell}>
                    {r.linkedinUrl && isSafeHttpsUrl(r.linkedinUrl) ? (
                      <a href={r.linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-primary-light underline">
                        Profile<span className="sr-only"> of {r.name} on LinkedIn (opens in a new tab)</span>
                      </a>
                    ) : (
                      blank
                    )}
                  </td>
                  {showCnic && <td className={`${cell} whitespace-nowrap tabular-nums`}>{r.cnic ?? blank}</td>}
                  <td className={cell}>
                    <time dateTime={r.createdAt}>{formatEventDate(r.createdAt, timeZone)}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTable>
      )}
      <Pager page={page} pageCount={pageCount} href={(n) => `/admin/registrations?event=${event.id}&page=${n}`} />
    </main>
  );
}
