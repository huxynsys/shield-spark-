import type { Metadata } from "next";
import { AdminPageHeader, EmptyState } from "@/components/features/admin/AdminPage";
import { ReadToggleButton } from "@/components/features/admin/ReadToggleButton";
import { Button } from "@/components/ui/Button";
import { formatEventDate } from "@/lib/format-date";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listInbox } from "@/server/services/inbox-service";
export const metadata: Metadata = { title: "Inbox" };
const KIND_LABELS = { contact: "Contact", collaboration: "Collaboration" } as const;
const pageHref = (page: number, unreadOnly: boolean) => `/admin/inbox?${unreadOnly ? "filter=unread&" : ""}page=${page}`;
export default async function AdminInboxPage({ searchParams }: { searchParams: Promise<{ page?: string; filter?: string }> }) {
  await requireAdminPage();
  const { page: pageParam, filter } = await searchParams;
  const { messages, page, pageCount, unread, unreadOnly } = await listInbox(pageParam, filter);
  const timeZone = getSiteTimeZone();
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader
        title="Inbox"
        description={
          <span role="status">{unread === 0 ? "No unread messages" : unread === 1 ? "1 unread message" : `${unread} unread messages`}</span>
        }
      />
      <nav aria-label="Filter messages" className="mt-6 flex gap-2">
        <Button href="/admin/inbox" variant={unreadOnly ? "secondary" : "primary"}>
          All
        </Button>
        <Button href="/admin/inbox?filter=unread" variant={unreadOnly ? "primary" : "secondary"}>
          Unread
        </Button>
      </nav>
      {messages.length === 0 ? (
        <EmptyState icon="inbox" title={unreadOnly ? "You have read every message." : "No messages yet."}>
          {unreadOnly ? "New contact and collaboration messages will show up here." : "Messages from the Contact and Collaborations forms arrive here."}
        </EmptyState>
      ) : (
        <ul className="mt-6 space-y-4">
          {messages.map((m) => (
            <li key={m.id}>
              <article aria-labelledby={`m-${m.id}`} className={`rounded-2xl border p-5 ${m.readAt ? "border-white/10 bg-surface/30" : "border-primary/50 bg-surface/60"}`}>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-primary/40 px-3 py-1 font-semibold text-primary-light">{KIND_LABELS[m.kind]}</span>
                  <span className={m.readAt ? "text-muted" : "font-semibold text-primary-light"}>{m.readAt ? "Read" : "Unread"}</span>
                  <time dateTime={m.createdAt} className="text-muted">
                    {formatEventDate(m.createdAt, timeZone)}
                  </time>
                </div>
                <h2 id={`m-${m.id}`} className="mt-3 text-lg font-semibold">
                  {m.name}
                  {m.organisation ? <span className="font-normal text-muted"> · {m.organisation}</span> : null}
                </h2>
                <p className="text-sm">
                  <a href={`mailto:${m.email}`} className="inline-flex min-h-11 items-center text-primary-light underline">
                    {m.email}
                  </a>
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm sm:text-base">{m.message}</p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <ReadToggleButton id={m.id} read={m.readAt !== null} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
      {pageCount > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
          {page > 1 ? <Button href={pageHref(page - 1, unreadOnly)} variant="secondary">Previous</Button> : <span />}
          <span className="text-sm text-muted">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? <Button href={pageHref(page + 1, unreadOnly)} variant="secondary">Next</Button> : <span />}
        </nav>
      )}
    </main>
  );
}
