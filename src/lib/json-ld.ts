import { socialLinks } from "@/lib/social-links";
import type { SiteSettings } from "@/types/content";
import type { EventRecord } from "@/types/event";

/** Serialises structured data for a script tag. "<" is escaped so admin text cannot close the tag. */
export const serializeJsonLd = (data: object): string => JSON.stringify(data).replace(/</g, "\\u003c");

/** schema.org Event for one public event. `platform` is free text, so it is a Place name, not an assumed online link. */
export function buildEventJsonLd(event: EventRecord, siteUrl: string) {
  const url = `${siteUrl}/events/${event.id}`;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: event.startsAt,
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "Place", name: event.platform },
    url,
    ...(event.bannerUrl ? { image: [event.bannerUrl] } : {}),
    ...(event.speaker ? { performer: { "@type": "Person", name: event.speaker } } : {}),
    organizer: { "@type": "Organization", name: "ShieldSpark", url: siteUrl },
  };
}

/** schema.org Organization. `sameAs` lists only the social links admins have set, so search engines can tie them to the site. */
export function buildOrganizationJsonLd(settings: SiteSettings, siteUrl: string) {
  const sameAs = socialLinks(settings).map((link) => link.href);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ShieldSpark",
    url: siteUrl,
    logo: `${siteUrl}/logo-shieldspark.png`,
    description: "A student cybersecurity community running webinars, CTFs and workshops.",
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}
