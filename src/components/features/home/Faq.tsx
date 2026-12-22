import Link from "next/link";
import { Section } from "@/components/ui/Section";

/** Short answers built only from facts already on the site (ux.md heuristic 10). */
const QUESTIONS = [
  {
    q: "What is a CTF?",
    a: "CTF stands for Capture The Flag: cyber security challenges where you solve puzzles to find hidden flags. You register on our Events page, and the contest itself runs on an external platform.",
  },
  {
    q: "I am new to cyber security. Where do I start?",
    a: "Start with a webinar or a workshop. They introduce the topics step by step. You can also use the \"Ask a question\" button in the corner of this page to ask which event suits you.",
  },
  {
    q: "How do I register for an event?",
    a: "Open the event on the Events page and fill in the Register form with your name and email. The form closes at the registration deadline or when the spots are gone.",
  },
] as const;

/** Uses native details/summary, so it works without JavaScript and with the keyboard. */
export function Faq() {
  return (
    <Section id="faq" title="Common questions">
      <div className="max-w-3xl space-y-3">
        {QUESTIONS.map(({ q, a }) => (
          <details key={q} className="group rounded-2xl border border-white/10 bg-surface px-5">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold">
              <h3 className="text-balance text-base">{q}</h3>
              <span aria-hidden="true" className="text-primary-light transition-transform group-open:rotate-45 motion-reduce:transition-none">
                +
              </span>
            </summary>
            <p className="pb-4 text-sm text-muted">{a}</p>
          </details>
        ))}
        <p className="pt-2 text-sm text-muted">
          Another question?{" "}
          <Link href="/contact" className="inline-flex min-h-11 items-center text-primary-light underline">
            Contact us
          </Link>
        </p>
      </div>
    </Section>
  );
}
