import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-config";
import { listUpcomingEvents } from "@/server/services/event-service";

export const revalidate = 3600;

const PAGES = ["", "/about", "/team", "/events", "/collaborations", "/contact"];
const MAX_PAGES = 10;

/** Public pages plus every upcoming event. A database failure still returns the fixed pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const entries: MetadataRoute.Sitemap = PAGES.map((path) => ({ url: `${site}${path}` }));
  try {
    let cursor: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await listUpcomingEvents({ limit: 50, cursor });
      entries.push(...result.events.map((event) => ({ url: `${site}/events/${event.id}`, lastModified: event.createdAt })));
      if (!result.nextCursor) break;
      cursor = result.nextCursor;
    }
  } catch {
    console.error("sitemap: could not load events.");
  }
  return entries;
}
