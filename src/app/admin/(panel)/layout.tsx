import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/features/admin/SignOutButton";
import { getAdmin } from "@/server/auth/admin-session";
/** Later tasks add one link per section (team, settings) inside the nav.
 * Every page in this group needs a verified admin. The check runs on the server for each request. */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <>
      <header className="border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <nav aria-label="Admin" className="flex flex-wrap items-center gap-1">
            <Link href="/admin" className="mr-2 inline-flex min-h-11 items-center font-display font-bold">
              Admin
            </Link>
            <Link href="/admin/events" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:text-primary-light">
              Events
            </Link>
            <Link href="/admin/team" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:text-primary-light">
              Team
            </Link>
            <Link href="/admin/achievements" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:text-primary-light">
              Achievements
            </Link>
            <Link href="/admin/settings" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:text-primary-light">
              Contact and links
            </Link>
            <Link href="/admin/inbox" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:text-primary-light">
              Inbox
            </Link>
            <Link href="/admin/registrations" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm hover:text-primary-light">
              Registrations
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">{admin.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      {children}
    </>
  );
}
