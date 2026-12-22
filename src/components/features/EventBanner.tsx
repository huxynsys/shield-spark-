import Image from "next/image";
import { isOwnStorageImage } from "@/lib/event-banner";
import { EVENT_CATEGORY_LABELS, type EventRecord } from "@/types/event";

type EventBannerProps = {
  event: Pick<EventRecord, "title" | "category" | "bannerUrl">;
  sizes: string;
  width?: number;
};

/** The uploaded banner when it is in our own storage, otherwise a plain panel with the category name (no image to load). */
export function EventBanner({ event, sizes, width = 640 }: EventBannerProps) {
  const label = EVENT_CATEGORY_LABELS[event.category];
  if (event.bannerUrl && isOwnStorageImage(event.bannerUrl, process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return (
      <Image
        src={event.bannerUrl}
        alt={`${event.title} banner`}
        width={width}
        height={Math.round((width * 9) / 16)}
        sizes={sizes}
        className="aspect-video w-full object-cover"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="flex aspect-video w-full items-center justify-center bg-linear-to-br from-surface to-surface-deep"
    >
      <span className="font-display text-3xl font-bold text-primary-light">{label}</span>
    </div>
  );
}
