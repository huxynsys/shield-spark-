import { TeamCard } from "@/components/features/TeamCard";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import type { TeamMember } from "@/types/content";
const STRIP_COUNT = 3;
/** The first few people, so visitors see who runs the community. With no team entered, the section is left out. */
export function TeamStrip({ members }: { members: TeamMember[] }) {
  if (members.length === 0) return null;
  return (
    <Section id="team" title="Meet the Team">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {members.slice(0, STRIP_COUNT).map((member) => (
          <li key={member.id}>
            <TeamCard member={member} />
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <Button href="/team" variant="secondary" className="w-full sm:w-auto">
          Meet everyone
        </Button>
      </div>
    </Section>
  );
}
