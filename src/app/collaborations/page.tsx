import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { getSiteSettings } from "@/server/services/content-service";

export const metadata: Metadata = {
  title: "Collaborations",
  description:
    "Partner with ShieldSpark, a student cybersecurity community, on joint webinars, workshops and events with societies, communities and organizations.",
};

/** The contact email is admin-edited; refresh every 5 minutes. Saving in the admin area will refresh sooner. */
export const revalidate = 300;

const REASONS = [
  {
    title: "Students who want to practise",
    text: "Our members are students and aspiring professionals who want hands-on cybersecurity experience, not only theory.",
  },
  {
    title: "A shared mission",
    text: "We value collaboration, practical learning and ethical, responsible cybersecurity, and we like to work with partners who do too.",
  },
] as const;

const OPPORTUNITIES = [
  {
    title: "Joint webinars and workshops",
    text: "Co-host a session, bring a speaker, or share a hands-on lab with our community.",
  },
  {
    title: "Event partnerships",
    text: "Partner with us on events, including CTF competitions. Registration and event details are handled here, while a contest can run on an external platform.",
  },
  {
    title: "Knowledge sharing",
    text: "Exchange resources, ideas and experience between our communities and yours.",
  },
] as const;

const PARTNERS = [
  "Other cybersecurity communities",
  "University societies and student clubs",
  "Organizations that support cybersecurity learning",
  "Industry professionals",
] as const;

const bodyText = "max-w-3xl text-base text-muted sm:text-lg";

export default async function CollaborationsPage() {
  const settings = await getSiteSettings();

  return (
    <main className="flex flex-1 flex-col">
      <header className="px-4 pb-8 pt-32 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-5xl">
            Collaborations
          </h1>
          <p className={`mt-4 ${bodyText}`}>
            ShieldSpark grows through partnerships with cybersecurity communities, university societies, organizations
            and industry professionals. Let us build something useful for students together.
          </p>
        </div>
      </header>

      <Section id="why" title="Why Collaborate With ShieldSpark?">
        <ul className="grid gap-6 sm:grid-cols-2">
          {REASONS.map(({ title, text }) => (
            <li key={title} className="rounded-2xl border border-white/10 bg-surface p-6">
              <h3 className="text-lg font-semibold text-primary-light">{title}</h3>
              <p className="mt-2 text-sm text-muted sm:text-base">{text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="opportunities" title="Collaboration Opportunities">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {OPPORTUNITIES.map(({ title, text }) => (
            <li key={title} className="rounded-2xl border border-white/10 bg-surface p-6">
              <h3 className="text-lg font-semibold text-primary-light">{title}</h3>
              <p className="mt-2 text-sm text-muted sm:text-base">{text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="partners" title="Who We Would Like to Work With">
        <ul className="grid max-w-4xl gap-4 sm:grid-cols-2">
          {PARTNERS.map((partner) => (
            <li key={partner} className="flex gap-3 text-muted">
              <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />
              <span>{partner}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Task D3 replaces the buttons below with the collaboration inquiry form. */}
      <Section id="inquiry" title="Start a Collaboration">
        <p className={bodyText}>Tell us about your community or organization and what you have in mind.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button href="/contact" className="w-full sm:w-auto">
            Contact us
          </Button>
          {settings.contactEmail && (
            <Button href={`mailto:${settings.contactEmail}`} variant="secondary" className="w-full sm:w-auto">
              {settings.contactEmail}
            </Button>
          )}
        </div>
      </Section>
    </main>
  );
}
