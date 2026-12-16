import Link from "next/link";
import { eventsHref } from "@/lib/events-url";
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, type EventCategory } from "@/types/event";

const base =
  "inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Links, not buttons: each choice is a shareable address, and it works without JavaScript. Choosing starts both lists on page one. */
export function EventCategoryFilter({ active }: { active?: EventCategory }) {
  const options: { label: string; href: string; selected: boolean }[] = [
    { label: "All", href: eventsHref({}), selected: active === undefined },
    ...EVENT_CATEGORIES.map((category) => ({
      label: EVENT_CATEGORY_LABELS[category],
      href: eventsHref({ category }),
      selected: active === category,
    })),
  ];

  return (
    <nav aria-label="Filter events by category" className="mt-6">
      <ul className="flex flex-wrap gap-2">
        {options.map(({ label, href, selected }) => (
          <li key={label}>
            <Link
              href={href}
              aria-current={selected ? "true" : undefined}
              className={`${base} ${selected ? "border-transparent bg-primary text-background" : "border-white/20 text-foreground hover:border-primary hover:text-primary-light"}`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
