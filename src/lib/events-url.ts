type State = { category?: string | null; upcoming?: string | null; past?: string | null };

/** Link to /events with the chosen category and the page positions of the two lists, so moving one list keeps the rest where it is. */
export function eventsHref(cursors: State, anchor?: "upcoming" | "past"): string {
  const params = new URLSearchParams();
  if (cursors.category) params.set("category", cursors.category);
  if (cursors.upcoming) params.set("upcoming", cursors.upcoming);
  if (cursors.past) params.set("past", cursors.past);
  const query = params.toString();
  return `/events${query ? `?${query}` : ""}${anchor ? `#${anchor}` : ""}`;
}
