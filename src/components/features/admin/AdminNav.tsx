"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "./AdminIcon";

export const ADMIN_NAV: { href: string; label: string; icon: AdminIconName }[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/events", label: "Events", icon: "calendar" },
  { href: "/admin/registrations", label: "Registrations", icon: "registrations" },
  { href: "/admin/inbox", label: "Inbox", icon: "inbox" },
  { href: "/admin/team", label: "Team", icon: "team" },
  { href: "/admin/achievements", label: "Achievements", icon: "trophy" },
  { href: "/admin/settings", label: "Contact and links", icon: "link" },
];

/** The dashboard matches only itself; every other section also matches its sub-pages (new, edit). */
export const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

/** The admin sections, with the current one highlighted and announced to screen readers. */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin">
      <ul className="space-y-1">
        {ADMIN_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 ${
                  active ? "bg-primary/15 text-primary-light" : "text-muted hover:bg-white/5 hover:text-foreground"
                }`}
              >
                <AdminIcon name={item.icon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phone and tablet menu: a button that opens the same sections, and closes again after a choice. */
export function AdminMobileMenu({ footer }: { footer: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="admin-mobile-menu"
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold hover:border-primary"
      >
        <AdminIcon name={open ? "close" : "menu"} />
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        <div id="admin-mobile-menu" className="absolute inset-x-0 top-full border-b border-white/10 bg-background px-4 pb-6 pt-2 shadow-lg shadow-background">
          <AdminNav onNavigate={() => setOpen(false)} />
          <div className="mt-4 border-t border-white/10 pt-4">{footer}</div>
        </div>
      )}
    </>
  );
}
