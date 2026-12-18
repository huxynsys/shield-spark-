import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { TeamCard } from "@/components/features/TeamCard";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { getTeamMembers } from "@/server/services/content-service";

export const metadata: Metadata = pageMetadata("Our Team", "Meet the founding team and the people who manage ShieldSpark, a student cybersecurity community: their roles, skills and LinkedIn profiles.");

/** The team is edited by admins and changes rarely; refresh every 5 minutes. Saving in the admin area will refresh sooner. */
export const revalidate = 300;

export default async function TeamPage() {
  const members = await getTeamMembers();

  return (
    <main className="flex flex-1 flex-col">
      <header className="px-4 pb-8 pt-32 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-5xl">
            Our Team
          </h1>
          <p className="mt-4 max-w-3xl text-base text-muted sm:text-lg">
            Meet the founding team and the people who manage the ShieldSpark cybersecurity community.
          </p>
        </div>
      </header>

      <Section id="team" title="Meet the Team">
        {members.length === 0 ? (
          <div className="max-w-2xl rounded-2xl border border-white/10 bg-surface p-6">
            <p className="text-muted">Team profiles are coming soon. In the meantime, you can reach us through the contact page.</p>
            <div className="mt-4">
              <Button href="/contact" variant="secondary" className="w-full sm:w-auto">
                Contact us
              </Button>
            </div>
          </div>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <li key={member.id}>
                <TeamCard member={member} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </main>
  );
}
