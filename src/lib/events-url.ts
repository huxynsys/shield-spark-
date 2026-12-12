type Cursors = { upcoming?: string | null; past?: string | null };

/** Link to /events with the page positions of the two lists, so moving one list keeps the other where it is. */
export function eventsHref(cursors: Cursors, anchor?: "upcoming" | "past"): string {
  const params = new URLSearchParams();
  if (cursors.upcoming) params.set("upcoming", cursors.upcoming);
  if (cursors.past) params.set("past", cursors.past);
  const query = params.toString();
  return `/events${query ? `?${query}` : ""}${anchor ? `#${anchor}` : ""}`;
}
