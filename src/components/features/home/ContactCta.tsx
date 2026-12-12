import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import type { SiteSettings } from "@/types/content";

export function ContactCta({ settings }: { settings: SiteSettings }) {
  return (
    <Section id="contact" title="Get in Touch">
      <p className="max-w-2xl text-base text-muted sm:text-lg">
        Have a question, an idea for an event, or want to work with us? We would like to hear from you.
      </p>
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
  );
}
