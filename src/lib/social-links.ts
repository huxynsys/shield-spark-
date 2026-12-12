import type { SiteSettings } from "@/types/content";

export type SocialLink = { name: "LinkedIn" | "Instagram" | "WhatsApp"; href: string };

/** The social links that are set, in a fixed order. Unset ones are left out, never replaced by a guess. */
export function socialLinks(settings: SiteSettings): SocialLink[] {
  const candidates: [SocialLink["name"], string | null][] = [
    ["LinkedIn", settings.linkedinUrl],
    ["Instagram", settings.instagramUrl],
    ["WhatsApp", settings.whatsappUrl],
  ];
  return candidates.flatMap(([name, href]) => (href ? [{ name, href }] : []));
}
