import { buildEventCalendar, calendarFilename } from "@/lib/ics";
import { errorJson } from "@/server/http";
import { getEvent } from "@/server/services/event-service";

export const dynamic = "force-dynamic";

/** The site's public address: the configured one, or the one this request came to. */
function siteBase(request: Request): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  } catch {
    return new URL(request.url);
  }
}

/**
 * Downloads a calendar file (.ics) for one event. A public read like the event page itself, so there is
 * no rate limit, but the answer may be cached for five minutes by browsers and the CDN.
 * A malformed ID is a plain 404 (getEvent checks it before any database call).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let event;
  try {
    event = await getEvent(id);
  } catch {
    console.error("calendar: could not load the event.");
    return errorJson(500, "server_error", "Something went wrong on our side. Please try again.");
  }
  if (!event) return errorJson(404, "not_found", "We could not find that event.");

  try {
    const base = siteBase(request);
    const body = buildEventCalendar({ event, url: new URL(`/events/${event.id}`, base).href, host: base.hostname });
    return new Response(body, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${calendarFilename(event.title)}"`,
        "Cache-Control": "public, max-age=300, s-maxage=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error("calendar: could not build the calendar file.");
    return errorJson(500, "server_error", "Something went wrong on our side. Please try again.");
  }
}
