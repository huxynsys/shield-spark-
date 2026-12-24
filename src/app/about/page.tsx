import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import Image from "next/image";
import Link from "next/link";
import { SocialButtons } from "@/components/features/SocialButtons";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SITE_TAGLINE } from "@/lib/nav";
import { getSiteSettings } from "@/server/services/content-service";

export const metadata: Metadata = pageMetadata("About Us", "Learn about ShieldSpark, a student cybersecurity community: our story, vision, mission, values, and what our name and logo mean.");


const VALUES = [
  { name: "Learning", meaning: "Continuous learning and knowledge sharing." },
  { name: "Practicality", meaning: "Applying knowledge through hands-on experience." },
  { name: "Collaboration", meaning: "Growing together as a community." },
  { name: "Innovation", meaning: "Exploring new ideas and solutions." },
  { name: "Security", meaning: "Promoting responsible cyber security practices." },
  { name: "Integrity", meaning: "Practising ethical and responsible security work." },
] as const;

const LOGO_PARTS = [
  {
    name: "Shield",
    meaning: "Defense",
    text: "Protection, security and resilience, and our commitment to defending the digital world.",
  },
  {
    name: "Lightning bolt",
    meaning: "Speed and offense",
    text: "Speed, energy and innovation, and the offensive side of security, including ethical hacking and penetration testing.",
  },
  {
    name: "C, I and A",
    meaning: "The CIA triad",
    text: "Confidentiality, Integrity and Availability: the three principles of information security, placed around the shield.",
  },
] as const;

const LEADERS = [
  { name: "Lal Hussain", role: "Founder and President" },
  { name: "Muhammad Shahid", role: "Founding Member, Head of Media and Brand Strategy" },
  { name: "Muhammad Zubair", role: "Founding Member, Head of Web and Operations" },
  { name: "Abdullah Malik", role: "Founding Member, Head of Events and Collaborations" },
  { name: "Tamheed Tariq", role: "Founding Member, Head of CTFs and Labs" },
] as const;

const OBJECTIVES = [
  "Offer an inclusive, collaborative platform where students learn cyber security.",
  "Give students hands-on experience and practical technical skills.",
  "Run webinars, CTF competitions and workshops.",
  "Share knowledge across the community.",
  "Work with security communities and organizations.",
  "Connect students with like-minded peers and industry professionals.",
] as const;

const bodyText = "max-w-[70ch] text-base text-muted sm:text-lg";

export default async function AboutPage() {
  const settings = await getSiteSettings();

  return (
    <main className="flex flex-1 flex-col">
      <header className="px-4 pb-8 pt-32 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">
            About ShieldSpark
          </h1>
          <p className={`mt-4 ${bodyText}`}>A student cybersecurity community. {SITE_TAGLINE}</p>
        </div>
      </header>

      <Section id="story" title="Our Story">
        <div className={`space-y-4 ${bodyText}`}>
          <p>
            ShieldSpark is a student-focused cybersecurity community. It exists to empower students and aspiring
            security professionals through learning, practical experience, collaboration and innovation.
          </p>
          <p>
            Through community-driven learning, knowledge sharing and collaboration, we aim to bridge the gap between
            theoretical knowledge and practical cyber security skills. Our goal is an environment where students learn
            together, build their capabilities, develop innovative ideas and grow into responsible cyber security
            professionals.
          </p>
          <p>
            ShieldSpark was founded by Lal Hussain on 8 December 2026, together with four founding members who
            continue to lead its work today.
          </p>
        </div>
      </Section>

      <Section id="leadership" title="Founders and Leadership">
        <p className={bodyText}>
          Lal Hussain founded ShieldSpark and serves as its President. Muhammad Shahid, Muhammad Zubair, Abdullah Malik
          and Tamheed Tariq joined him as founding members, and each now leads one area of our cyber security work.
        </p>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {LEADERS.map(({ name, role }) => (
            <li key={name} className="rounded-2xl border border-white/10 bg-surface p-6">
              <h3 className="text-lg font-semibold text-foreground">{name}</h3>
              <p className="mt-2 text-sm text-muted">{role}</p>
            </li>
          ))}
        </ul>
        <p className={`mt-6 ${bodyText}`}>
          Meet the wider team on the <Link href="/team" className="text-primary underline underline-offset-4">Our Team</Link> page.
        </p>
      </Section>

      <Section id="vision" title="Vision">
        <p className={bodyText}>
          To build a knowledgeable, skilled and collaborative generation of cyber security professionals by empowering
          students to explore security, develop practical skills, innovate and contribute to a safer digital world.
        </p>
      </Section>

      <Section id="mission" title="Mission">
        <div className={`space-y-4 ${bodyText}`}>
          <p>
            To provide students with an inclusive and collaborative platform where they can learn cyber security, gain
            hands-on experience, develop technical skills, and connect with like-minded people and industry
            professionals.
          </p>
          <p>
            We work towards this through practical learning opportunities, webinars, CTF competitions, workshops,
            knowledge sharing, and collaborations with security communities and organizations.
          </p>
        </div>
      </Section>

      <Section id="values" title="Core Values">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {VALUES.map(({ name, meaning }) => (
            <li key={name} className="rounded-2xl border border-white/10 bg-surface p-6">
              <h3 className="text-lg font-semibold text-primary-light">{name}</h3>
              <p className="mt-2 text-sm text-muted">{meaning}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="name" title="The Meaning Behind Our Name">
        <div className={`space-y-4 ${bodyText}`}>
          <p>
            ShieldSpark joins two ideas. The shield stands for defense: protecting people and systems. The spark stands
            for speed and energy, and for the offensive side of security that helps us find weaknesses before attackers
            do.
          </p>
          <p>Together they describe our approach: understand how to attack so that you can defend well.</p>
        </div>
      </Section>

      <Section id="logo" title="Our Logo">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          {/* The logo has black lettering, so it sits on a light panel. The foreground token is white. */}
          <div className="rounded-2xl bg-foreground p-6">
            <Image
              src="/logo-shieldspark.png"
              alt="ShieldSpark logo: an orange lightning bolt on a dark shield, with the letters C, I and A around it"
              width={759}
              height={668}
              sizes="(min-width: 1024px) 480px, 100vw"
              className="mx-auto h-auto w-full max-w-md"
            />
          </div>
          <ul className="space-y-6">
            {LOGO_PARTS.map(({ name, meaning, text }) => (
              <li key={name}>
                <h3 className="text-lg font-semibold text-primary-light">
                  {name}: {meaning}
                </h3>
                <p className="mt-1 text-sm text-muted sm:text-base">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="objectives" title="Our Objectives">
        <ul className="grid max-w-4xl gap-4 sm:grid-cols-2">
          {OBJECTIVES.map((objective) => (
            <li key={objective} className="flex gap-3 text-muted">
              <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />
              <span>{objective}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="join" title="Join ShieldSpark">
        <p className={bodyText}>Become part of ShieldSpark. Join our growing cybersecurity community.</p>
        <div className="mt-6 flex flex-col gap-4">
          <SocialButtons settings={settings} />
          <div>
            <Button href="/events" className="w-full sm:w-auto">
              Browse events
            </Button>
          </div>
        </div>
      </Section>
    </main>
  );
}
