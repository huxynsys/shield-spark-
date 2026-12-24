import { FeaturedEvents } from "@/components/features/FeaturedEvents";
import { AchievementsSection } from "@/components/features/home/AchievementsSection";
import { CyberOps } from "@/components/features/home/CyberOps";
import { ContactCta } from "@/components/features/home/ContactCta";
import { Faq } from "@/components/features/home/Faq";
import { JoinCommunity } from "@/components/features/home/JoinCommunity";
import { WhatWeDo } from "@/components/features/home/WhatWeDo";
import { WhoWeAre } from "@/components/features/home/WhoWeAre";
import { TeamStrip } from "@/components/features/home/TeamStrip";
import { Hero } from "@/components/ui/Hero";
import { buildOrganizationJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getSiteUrl } from "@/lib/site-config";
import { getAchievements, getSiteSettings, getTeamMembers } from "@/server/services/content-service";


export default async function HomePage() {
  const [achievements, settings, team] = await Promise.all([getAchievements(), getSiteSettings(), getTeamMembers()]);

  return (
    <main className="flex flex-1 flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildOrganizationJsonLd(settings, getSiteUrl())) }} />
      <Hero />
      <CyberOps />
      <FeaturedEvents />
      <WhatWeDo />
      <WhoWeAre />
      <TeamStrip members={team} />
      <AchievementsSection achievements={achievements} />
      <JoinCommunity settings={settings} />
      <Faq />
      <ContactCta settings={settings} />
    </main>
  );
}
