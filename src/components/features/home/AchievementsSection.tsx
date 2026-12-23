import Image from "next/image";
import { Section } from "@/components/ui/Section";
import { isOwnStorageImage } from "@/lib/event-banner";
import { ACHIEVEMENT_KIND_LABELS, type Achievement } from "@/types/content";

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** "2024-11-02" as "2 Nov 2024". The value is a plain date, so it is read and shown in UTC to avoid a day shift. */
const formatReceived = (date: string) => DATE.format(new Date(`${date}T00:00:00Z`));

function Recognition({ achievement }: { achievement: Achievement }) {
  const { kind, label, details, issuer, receivedOn, imageUrl } = achievement;
  const kindLabel = ACHIEVEMENT_KIND_LABELS[kind];
  const showImage = imageUrl !== null && isOwnStorageImage(imageUrl, process.env.NEXT_PUBLIC_SUPABASE_URL);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface">
      {showImage && (
        <div className="flex aspect-4/3 items-center justify-center bg-background/40 p-4">
          <Image
            src={imageUrl}
            alt={`${kindLabel}: ${label}`}
            width={480}
            height={360}
            sizes="(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw"
            className="h-full w-full object-contain"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-6">
        <p className="w-fit rounded-full border border-primary/40 px-3 py-1 text-xs font-semibold text-primary-light">{kindLabel}</p>
        <h3 className="text-balance text-lg font-semibold">{label}</h3>
        {(issuer || receivedOn) && (
          <p className="text-sm text-muted">
            {issuer}
            {issuer && receivedOn && " · "}
            {receivedOn && <time dateTime={receivedOn}>{formatReceived(receivedOn)}</time>}
          </p>
        )}
        {details && <p className="whitespace-pre-line text-sm text-muted">{details}</p>}
      </div>
    </article>
  );
}

/**
 * Numbers and recognition entered by an admin: milestones as a row of figures, then shields, awards and
 * certificates as cards with their picture. With none entered, the whole section is left out.
 */
export function AchievementsSection({ achievements }: { achievements: Achievement[] }) {
  if (achievements.length === 0) return null;
  const milestones = achievements.filter((a) => a.kind === "milestone");
  const recognitions = achievements.filter((a) => a.kind !== "milestone");
  return (
    <Section id="achievements" title="Our Achievements">
      {milestones.length > 0 && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {milestones.map(({ id, label, value }) => (
            <li key={id} className="rounded-2xl border border-white/10 bg-surface p-6 text-center">
              <p className="font-display text-4xl font-bold text-primary-light">{value}</p>
              <p className="mt-2 text-sm text-muted">{label}</p>
            </li>
          ))}
        </ul>
      )}
      {recognitions.length > 0 && (
        <ul className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${milestones.length > 0 ? "mt-10" : ""}`}>
          {recognitions.map((achievement) => (
            <li key={achievement.id}>
              <Recognition achievement={achievement} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
