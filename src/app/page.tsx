import { FeaturedEvents } from "@/components/features/FeaturedEvents";
import { AchievementsSection } from "@/components/features/home/AchievementsSection";
import { ContactCta } from "@/components/features/home/ContactCta";
import { JoinCommunity } from "@/components/features/home/JoinCommunity";
import { WhatWeDo } from "@/components/features/home/WhatWeDo";
import { WhoWeAre } from "@/components/features/home/WhoWeAre";
import { Hero } from "@/components/ui/Hero";
import { buildOrganizationJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getSiteUrl } from "@/lib/site-config";
import { getAchievements, getSiteSettings } from "@/server/services/content-service";

/** Events and admin-edited content change rarely; refresh every 5 minutes. Saving in the admin area will refresh sooner. */
export const revalidate = 300;

export default async function HomePage() {
  const [achievements, settings] = await Promise.all([getAchievements(), getSiteSettings()]);

  return (
    <main className="flex flex-1 flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildOrganizationJsonLd(settings, getSiteUrl())) }} />
      <Hero />
      <WhoWeAre />
      <WhatWeDo />
      <FeaturedEvents />
      <AchievementsSection achievements={achievements} />
      <JoinCommunity settings={settings} />
      <ContactCta settings={settings} />
    </main>
  );
}
