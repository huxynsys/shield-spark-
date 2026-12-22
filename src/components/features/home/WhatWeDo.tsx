import { Section } from "@/components/ui/Section";

const ACTIVITIES = [
  {
    title: "Webinars",
    text: "Sessions that introduce cybersecurity topics and connect students with industry professionals.",
  },
  {
    title: "Workshops",
    text: "Hands-on sessions where you practise skills instead of only reading about them.",
  },
  {
    title: "CTF competitions",
    text: "Capture The Flag challenges that test what you have learned. You register here, and the contest runs on an external platform.",
  },
  {
    title: "Practical activities",
    text: "Knowledge sharing and community projects that close the gap between theory and real practice.",
  },
] as const;

export function WhatWeDo() {
  return (
    <Section id="what-we-do" title="What We Do">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {ACTIVITIES.map(({ title, text }) => (
          <li key={title} className="rounded-2xl border border-white/10 bg-surface p-6">
            <h3 className="text-lg font-semibold text-primary-light">{title}</h3>
            <p className="mt-2 text-pretty text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
