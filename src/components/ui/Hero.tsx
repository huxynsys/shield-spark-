import Image from "next/image";
import { SITE_TAGLINE } from "@/lib/nav";
import { Button } from "./Button";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[min(70dvh,38rem)] flex-col items-center justify-center overflow-hidden px-4 pb-12 pt-32 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--color-surface-deep),transparent_65%)]"
      />
      {/* The logo has black lettering, so it sits on a light panel (same as the About page). */}
      <div className="mb-8 rounded-2xl bg-foreground p-3">
        <Image
          src="/logo-shieldspark.png"
          alt="ShieldSpark logo: an orange lightning bolt on a dark shield"
          width={759}
          height={668}
          sizes="96px"
          priority
          className="h-auto w-24"
        />
      </div>
      <h1 className="max-w-3xl bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-6xl lg:text-7xl">
        The student cybersecurity community
      </h1>
      <p className="mt-6 font-display text-sm tracking-wide text-foreground sm:text-base">{SITE_TAGLINE}</p>
      <p className="mt-4 max-w-xl text-pretty text-base text-muted sm:text-lg">
        Learn cyber security hands-on through webinars, Capture The Flag (CTF) competitions and workshops with fellow students.
      </p>
      <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
        <Button href="/events" className="w-full sm:w-auto sm:min-w-48">
          Browse events
        </Button>
        <Button href="#faq" variant="secondary" className="w-full sm:w-auto sm:min-w-48">
          New here? Start here
        </Button>
      </div>
    </section>
  );
}
