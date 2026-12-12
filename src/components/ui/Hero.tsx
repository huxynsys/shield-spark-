import { SITE_TAGLINE } from "@/lib/nav";
import { Button } from "./Button";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[min(85dvh,44rem)] flex-col items-center justify-center overflow-hidden px-4 pb-16 pt-32 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--color-surface-deep),transparent_65%)]"
      />
      <h1 className="max-w-3xl bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-6xl lg:text-7xl">
        The student cybersecurity community
      </h1>
      <p className="mt-6 font-display text-sm tracking-wide text-foreground sm:text-base">{SITE_TAGLINE}</p>
      <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
        Learn cyber security hands-on through webinars, CTF competitions and workshops with fellow students.
      </p>
      <Button href="/events" className="mt-8 w-full sm:w-auto sm:min-w-48">
        Browse events
      </Button>
    </section>
  );
}
