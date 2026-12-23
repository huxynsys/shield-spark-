import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminIcon } from "@/components/features/admin/AdminIcon";
import { AdminMobileMenu, AdminNav } from "@/components/features/admin/AdminNav";
import { SignOutButton } from "@/components/features/admin/SignOutButton";
import { getAdmin } from "@/server/auth/admin-session";

function Brand() {
  return (
    <Link href="/admin" className="flex min-h-11 items-center gap-3 rounded-xl">
      <Image src="/logo-shieldspark.png" alt="" width={36} height={32} className="h-8 w-9 object-contain" />
      <span className="leading-tight">
        <span className="block font-display text-sm font-bold tracking-wide">ShieldSpark</span>
        <span className="block text-xs text-muted">Admin panel</span>
      </span>
    </Link>
  );
}

function Account({ email }: { email: string }) {
  return (
    <div className="space-y-3">
      <p className="truncate text-sm text-muted" title={email}>
        {email}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <SignOutButton />
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-muted hover:text-foreground">
          <AdminIcon name="external" className="size-4" />
          View site
        </Link>
      </div>
    </div>
  );
}

/** Every page in this group needs a verified admin. The check runs on the server for each request.
 * Laptops get a fixed sidebar; phones and tablets get a top bar with a menu button. */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r border-white/10 bg-surface/25 px-4 py-6 lg:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <AdminNav />
        </div>
        <div className="border-t border-white/10 pt-4">
          <Account email={admin.email} />
        </div>
      </aside>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-background lg:hidden">
        <div className="relative flex items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Brand />
          <AdminMobileMenu footer={<Account email={admin.email} />} />
        </div>
      </header>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
