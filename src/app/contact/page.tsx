import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { MessageForm } from "@/components/features/MessageForm";
import { SocialButtons } from "@/components/features/SocialButtons";
import { Button } from "@/components/ui/Button";
import { socialLinks } from "@/lib/social-links";
import { Section } from "@/components/ui/Section";
import { getSiteSettings } from "@/server/services/content-service";
export const metadata: Metadata = pageMetadata(
  "Contact Us",
  "Contact ShieldSpark, a student cybersecurity community, by email, social media or the message form.",
);
/** The contact email and links are admin-edited; refresh every 5 minutes. */
export const revalidate = 300;
export default async function ContactPage() {
  const settings = await getSiteSettings();
  return (
    <main className="flex flex-1 flex-col">
      <header className="px-4 pb-8 pt-32 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-5xl">
            Contact Us
          </h1>
          <p className="mt-4 max-w-3xl text-base text-muted sm:text-lg">
            Questions, ideas for an event, or a wish to work with us? Send a message and we will get back to you.
          </p>
        </div>
      </header>
      {(settings.contactEmail || socialLinks(settings).length > 0) && (
        <Section id="channels" title="Reach Us">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {settings.contactEmail && (
              <Button href={`mailto:${settings.contactEmail}`} className="w-full sm:w-auto">
                {settings.contactEmail}
              </Button>
            )}
            <SocialButtons settings={settings} />
          </div>
        </Section>
      )}
      <Section id="message" title="Send a Message">
        <MessageForm kind="contact" siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
      </Section>
    </main>
  );
}
