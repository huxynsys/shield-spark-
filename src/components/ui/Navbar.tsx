"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LOGIN_LINK, NAV_LINKS, SITE_NAME } from "@/lib/nav";
import { Button } from "./Button";

const MENU_ID = "mobile-menu";

function linkClass(active: boolean) {
  return `inline-flex min-h-11 items-center rounded-full px-4 text-sm transition-colors hover:text-primary-light ${
    active ? "text-primary-light" : "text-foreground"
  }`;
}

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="fixed inset-x-4 top-4 z-50 mx-auto max-w-5xl">
      <nav
        aria-label="Main"
        className="flex items-center justify-between rounded-full border border-white/10 bg-surface/80 px-4 py-2 backdrop-blur"
      >
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-display text-lg font-bold bg-linear-to-r from-primary-light to-primary bg-clip-text text-transparent"
        >
          {SITE_NAME}
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(({ label, href }) => (
            <li key={href}>
              <Link href={href} className={linkClass(isActive(href))} aria-current={isActive(href) ? "page" : undefined}>
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link href={LOGIN_LINK.href} className={`${linkClass(isActive(LOGIN_LINK.href))} hidden md:inline-flex`}>
            {LOGIN_LINK.label}
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={MENU_ID}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-11 items-center justify-center rounded-full text-foreground hover:text-primary-light md:hidden"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </nav>

      {open && (
        <ul
          id={MENU_ID}
          className="mt-2 flex flex-col gap-1 rounded-2xl border border-white/10 bg-surface/95 p-3 backdrop-blur md:hidden"
        >
          {[...NAV_LINKS, LOGIN_LINK].map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                aria-current={isActive(href) ? "page" : undefined}
                className={`${linkClass(isActive(href))} w-full`}
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            <Button href="/events" onClick={() => setOpen(false)} className="w-full">
              Browse events
            </Button>
          </li>
        </ul>
      )}
    </header>
  );
}
