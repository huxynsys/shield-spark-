import { SocialButtons } from "@/components/features/SocialButtons";
import { Section } from "@/components/ui/Section";
import { SITE_TAGLINE } from "@/lib/nav";
import { socialLinks } from "@/lib/social-links";
import type { SiteSettings } from "@/types/content";

/** Links come from the admin settings. With none set, the section is left out instead of showing dead buttons. */
export function JoinCommunity({ settings }: { settings: SiteSettings }) {
  if (socialLinks(settings).length === 0) return null;
  return (
    <Section id="join" title="Join Our Community">
      <p className="max-w-2xl text-base text-muted sm:text-lg">
        {SITE_TAGLINE}. Join our growing student cybersecurity community and learn alongside people who share your goals.
      </p>
      <div className="mt-6">
        <SocialButtons settings={settings} />
      </div>
    </Section>
  );
}
