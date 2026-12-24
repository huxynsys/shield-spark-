import type { ReactNode } from "react";

type SectionProps = { id: string; title: string; children: ReactNode; className?: string };

/** A page section with its own h2, so screen reader users can jump between sections. The id also works as a link anchor (#id). */
export function Section({ id, title, children, className }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={["scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16", className].filter(Boolean).join(" ")}
    >
      <div className="mx-auto max-w-6xl">
        <h2 id={`${id}-title`} className="font-display text-2xl font-bold sm:text-3xl">
          {title}
        </h2>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
