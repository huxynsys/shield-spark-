import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-32 text-center sm:px-6">
      <h1 className="bg-linear-to-r from-primary-light via-primary to-foreground bg-clip-text font-display text-4xl font-bold text-transparent sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-4 text-base text-muted sm:text-lg">
        We could not find that page. It may have moved, or the address may have a typo.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button href="/">Go to the home page</Button>
        <Button href="/events" variant="secondary">
          Browse events
        </Button>
      </div>
    </main>
  );
}
