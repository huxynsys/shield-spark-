import Image from "next/image";
import { SITE_TAGLINE } from "@/lib/nav";
import { Button } from "./Button";
import { ThreatMap } from "./ThreatMap";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[min(85dvh,52rem)] flex-col items-center justify-center overflow-hidden px-4 pb-12 pt-32 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--color-surface-deep),transparent_65%)]"
      />
      <ThreatMap plain className="absolute left-1/2 top-24 -z-10 h-auto w-[min(95vw,64rem)] -translate-x-1/2 opacity-40" />
      <Image
        src="/logo-shield-mark.png"
        alt="ShieldSpark logo: an orange lightning bolt on a dark shield, with the letters C, I and A around it"
        width={470}
        height={478}
        sizes="(min-width: 1024px) 352px, (min-width: 640px) 288px, 224px"
        priority
        className="mb-8 h-auto w-56 sm:w-72 lg:w-88"
      />
      <h1 className="font-display text-5xl font-bold tracking-wide text-foreground sm:text-6xl lg:text-7xl">
        SHIELD <span className="text-primary">SPARK</span>
      </h1>
      <p className="mt-6 font-display text-sm tracking-wide text-foreground sm:text-base">{SITE_TAGLINE}</p>
      <p className="mt-4 max-w-xl text-pretty text-base text-muted sm:text-lg">
        A student cybersecurity community. Learn cyber security hands-on through webinars, Capture The Flag (CTF) competitions and workshops with fellow students.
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
