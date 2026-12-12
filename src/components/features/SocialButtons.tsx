import { Button } from "@/components/ui/Button";
import { socialLinks } from "@/lib/social-links";
import type { SiteSettings } from "@/types/content";

/** One outline button per social link that an admin has set. Renders nothing when none are set. */
export function SocialButtons({ settings }: { settings: SiteSettings }) {
  const links = socialLinks(settings);
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {links.map(({ name, href }) => (
        <li key={name}>
          <Button href={href} external variant="secondary" className="w-full sm:w-auto">
            {name}
          </Button>
        </li>
      ))}
    </ul>
  );
}
