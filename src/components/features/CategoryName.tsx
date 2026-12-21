import { EVENT_CATEGORY_LABELS, type EventCategory } from "@/types/event";

/** The category label. "CTF" carries its full name, so a hover or a screen reader can explain it. */
export function CategoryName({ category }: { category: EventCategory }) {
  const label = EVENT_CATEGORY_LABELS[category];
  return category === "ctf" ? (
    <abbr title="Capture The Flag" className="no-underline">
      {label}
    </abbr>
  ) : (
    label
  );
}
