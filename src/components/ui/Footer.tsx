import Link from "next/link";
import { NAV_LINKS, SITE_NAME, SITE_TAGLINE } from "@/lib/nav";
import { socialLinks } from "@/lib/social-links";
import { getSiteSettings } from "@/server/services/content-service";
import type { SiteSettings } from "@/types/content";

const linkClass = "inline-flex min-h-11 items-center px-2 text-sm text-muted hover:text-primary-light";

/** The footer's markup. Social links and the contact email appear only when an admin has set them. */
export function FooterView({ settings }: { settings: SiteSettings }) {
  const social = socialLinks(settings);
  const hasConnect = social.length > 0 || settings.contactEmail !== null;

  return (
    <footer className="border-t border-white/10 px-4 pb-24 pt-10 sm:px-6">
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="font-display text-lg font-bold">{SITE_NAME}</p>
          <p className="mt-1 text-sm text-muted">{SITE_TAGLINE}</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="px-2 text-sm font-semibold">Explore</h2>
          <ul className="mt-1 flex flex-wrap">
            {NAV_LINKS.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className={linkClass}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {hasConnect && (
          <div>
            <h2 className="px-2 text-sm font-semibold">Connect</h2>
            <ul className="mt-1 flex flex-col">
              {settings.contactEmail && (
                <li>
                  <a href={`mailto:${settings.contactEmail}`} className={linkClass}>
                    {settings.contactEmail}
                  </a>
                </li>
              )}
              {social.map(({ name, href }) => (
                <li key={name}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {name}
                    {" "}
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-xs text-muted">
        © {new Date().getFullYear()} {SITE_NAME}. A student cybersecurity community.
      </p>
    </footer>
  );
}

export async function Footer() {
  return <FooterView settings={await getSiteSettings()} />;
}
