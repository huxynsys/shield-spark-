import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { socialLinks } from "@/lib/social-links";
import { SITE_TAGLINE } from "@/lib/nav";
import type { SiteSettings } from "@/types/content";

/** Links come from the admin settings. With none set, the section is left out instead of showing dead buttons. */
export function JoinCommunity({ settings }: { settings: SiteSettings }) {
  const links = socialLinks(settings);
  if (links.length === 0) return null;
  return (
    <Section id="join" title="Join Our Community">
      <p className="max-w-2xl text-base text-muted sm:text-lg">
        {SITE_TAGLINE}. Join our growing student cybersecurity community and learn alongside people who share your goals.
      </p>
      <ul className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {links.map(({ name, href }) => (
          <li key={name}>
            <Button href={href} external variant="secondary" className="w-full sm:w-auto">
              {name}
            </Button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
