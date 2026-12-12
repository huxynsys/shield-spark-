import Image from "next/image";
import { isOwnStorageImage } from "@/lib/event-banner";
import { initials } from "@/lib/initials";
import type { TeamMember } from "@/types/content";

/** One person. With no photo (or a photo outside our own storage) it shows initials instead. */
export function TeamCard({ member }: { member: TeamMember }) {
  const showPhoto = isOwnStorageImage(member.photoUrl, process.env.NEXT_PUBLIC_SUPABASE_URL);

  return (
    <article className="flex h-full flex-col items-center gap-4 rounded-2xl border border-white/10 bg-surface p-6 text-center">
      {showPhoto && member.photoUrl ? (
        <Image
          src={member.photoUrl}
          alt={`Photo of ${member.name}`}
          width={160}
          height={160}
          sizes="128px"
          className="size-32 rounded-full object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex size-32 items-center justify-center rounded-full bg-linear-to-br from-primary-light to-primary font-display text-3xl font-bold text-background"
        >
          {initials(member.name)}
        </div>
      )}
      <div>
        <h3 className="text-lg font-semibold">{member.name}</h3>
        <p className="mt-1 text-sm font-semibold text-primary-light">{member.role}</p>
      </div>
      {member.skills && <p className="text-sm text-muted">Skills: {member.skills}</p>}
      {member.linkedinUrl && (
        <a
          href={member.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold hover:border-primary hover:text-primary-light"
        >
          LinkedIn{" "}
          <span className="sr-only">
            profile of {member.name} (opens in a new tab)
          </span>
        </a>
      )}
    </article>
  );
}
