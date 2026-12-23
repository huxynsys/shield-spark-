import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "@/components/features/admin/AdminIcon";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
import { Button } from "@/components/ui/Button";
import { formatEventDate, isoToZonedLocal } from "@/lib/format-date";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getDashboardSummary } from "@/server/services/dashboard-service";
import { EVENT_CATEGORY_LABELS, type EventRecord } from "@/types/event";

export const metadata: Metadata = { title: "Dashboard" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const KIND_LABELS = { contact: "Contact", collaboration: "Collaboration" } as const;

/** Day and short month of a date in the site time zone, for the calendar tile. */
function dayAndMonth(iso: string, timeZone: string) {
  const [, month, day] = isoToZonedLocal(iso, timeZone).slice(0, 10).split("-");
  return { day: String(Number(day)), month: MONTHS[Number(month) - 1] ?? "" };
}

function Stat({ label, value, note, href, icon }: { label: string; value: number; note: string; href: string; icon: AdminIconName }) {
  return (
    <div className="relative flex flex-col gap-1 bg-background p-5 transition-colors duration-150 has-[a:hover]:bg-surface/40">
      <dt className="flex items-center gap-2 text-sm text-muted">
        <AdminIcon name={icon} className="size-4 text-primary-light" />
        {label}
      </dt>
      <dd className="font-display text-3xl font-bold tabular-nums">{value}</dd>
      <dd className="text-sm text-muted">
        <Link href={href} className="after:absolute after:inset-0 hover:text-foreground">
          {note}
        </Link>
      </dd>
    </div>
  );
}

function Panel({ title, href, linkLabel, children }: { title: string; href: string; linkLabel: string; children: ReactNode }) {
  const id = `panel-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-white/10 bg-surface/30">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
        <h2 id={id} className="font-display text-sm font-bold uppercase tracking-wider">
          {title}
        </h2>
        <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary-light hover:text-foreground">
          {linkLabel}
          <AdminIcon name="arrow" className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  );
}

function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-5 py-8 text-center text-sm text-muted">
      <p>{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function Filling({ event }: { event: EventRecord }) {
  if (event.isCollaborative || event.capacity === null) {
    return <span className="text-sm text-muted">Registration on {event.partnerName ?? "the partner"}&apos;s site</span>;
  }
  const share = Math.min(100, Math.round((event.registeredCount / event.capacity) * 100));
  return (
    <span className="flex items-center gap-3 text-sm">
      <span aria-hidden="true" className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
      </span>
      <span className="tabular-nums text-muted">
        {event.registeredCount} of {event.capacity} registered
      </span>
    </span>
  );
}

export default async function AdminHomePage() {
  await requireAdminPage();
  const summary = await getDashboardSummary();
  const timeZone = getSiteTimeZone();
  const next = summary.nextEvents[0];
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader
        title="Dashboard"
        description="Upcoming events, new registrations and messages waiting for a reply."
        actions={
          <Button href="/admin/events/new" className="w-full gap-2 sm:w-auto">
            <AdminIcon name="plus" className="size-4" />
            New event
          </Button>
        }
      />

      <section aria-labelledby="glance-title" className="mt-6">
        <h2 id="glance-title" className="sr-only">
          At a glance
        </h2>
        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Upcoming events"
            value={summary.upcomingCount}
            note={next ? `Next: ${next.title}` : "Nothing scheduled yet"}
            href="/admin/events"
            icon="calendar"
          />
          <Stat label="Registrations" value={summary.registrationCount} note="Across every event" href="/admin/registrations" icon="registrations" />
          <Stat
            label="Unread messages"
            value={summary.unreadCount}
            note={summary.unreadCount === 0 ? "Inbox is clear" : "Open the inbox"}
            href={summary.unreadCount === 0 ? "/admin/inbox" : "/admin/inbox?filter=unread"}
            icon="inbox"
          />
          <Stat label="Team members" value={summary.teamCount} note="Manage the Team page" href="/admin/team" icon="team" />
        </dl>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Upcoming events" href="/admin/events" linkLabel="All events">
          {summary.nextEvents.length === 0 ? (
            <Empty action={<Button href="/admin/events/new">Create an event</Button>}>
              No upcoming events. Students can register as soon as you publish one.
            </Empty>
          ) : (
            <ul className="divide-y divide-white/10">
              {summary.nextEvents.map((event) => {
                const { day, month } = dayAndMonth(event.startsAt, timeZone);
                return (
                  <li key={event.id} className="relative flex items-center gap-4 px-5 py-4 transition-colors duration-150 has-[a:hover]:bg-white/[0.03]">
                    <span aria-hidden="true" className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-primary/30 bg-primary/10 leading-none">
                      <span className="font-display text-base font-bold text-primary-light tabular-nums">{day}</span>
                      <span className="mt-0.5 text-[0.65rem] uppercase tracking-wider text-muted">{month}</span>
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <Link href={`/admin/events/${event.id}`} className="block truncate font-semibold after:absolute after:inset-0 hover:text-primary-light">
                        {event.title}
                      </Link>
                      <p className="text-sm text-muted">
                        {EVENT_CATEGORY_LABELS[event.category]} · <time dateTime={event.startsAt}>{formatEventDate(event.startsAt, timeZone)}</time>
                      </p>
                      <Filling event={event} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <div className="grid content-start gap-6">
          <Panel title="Unread messages" href="/admin/inbox?filter=unread" linkLabel="Inbox">
            {summary.unreadMessages.length === 0 ? (
              <Empty>You have read every message.</Empty>
            ) : (
              <ul className="divide-y divide-white/10">
                {summary.unreadMessages.map((message) => (
                  <li key={message.id} className="px-5 py-4">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span className="font-semibold">{message.name}</span>
                      <span className="text-xs text-muted">{KIND_LABELS[message.kind]}</span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{message.message}</p>
                    <p className="mt-1 text-xs text-muted">
                      <time dateTime={message.createdAt}>{formatEventDate(message.createdAt, timeZone)}</time>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Latest registrations" href="/admin/registrations" linkLabel="All">
            {summary.latestRegistrations.length === 0 ? (
              <Empty>No registrations yet. They appear here as students sign up.</Empty>
            ) : (
              <ul className="divide-y divide-white/10">
                {summary.latestRegistrations.map((r) => (
                  <li key={`${r.eventId}-${r.createdAt}-${r.name}`} className="px-5 py-3">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-muted">
                      <Link href={`/admin/registrations?event=${r.eventId}`} className="inline-flex min-h-11 items-center hover:text-foreground">
                        {r.eventTitle}
                      </Link>
                      <span aria-hidden="true"> · </span>
                      <time dateTime={r.createdAt}>{formatEventDate(r.createdAt, timeZone)}</time>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </main>
  );
}
