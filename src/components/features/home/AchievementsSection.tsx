import { Section } from "@/components/ui/Section";
import type { Achievement } from "@/types/content";

/** Numbers and milestones entered by an admin. With none entered, the whole section is left out. */
export function AchievementsSection({ achievements }: { achievements: Achievement[] }) {
  if (achievements.length === 0) return null;
  return (
    <Section id="achievements" title="Our Achievements">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {achievements.map(({ id, label, value }) => (
          <li key={id} className="rounded-2xl border border-white/10 bg-surface p-6 text-center">
            <p className="bg-linear-to-r from-primary-light to-primary bg-clip-text font-display text-4xl font-bold text-transparent">
              {value}
            </p>
            <p className="mt-2 text-sm text-muted">{label}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
