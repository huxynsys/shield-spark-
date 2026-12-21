"use client";
import { Button } from "@/components/ui/Button";

/**
 * Shown when a page fails to render. The error itself is never shown: Next.js replaces server errors with a
 * generic one, and only its opaque reference (digest) is printed, so it can be matched to the server log.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-32 text-center sm:px-6">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Something went wrong</h1>
      <p className="mt-4 max-w-md text-muted">This page could not load. Please try again, or go back to the home page.</p>
      {digest && <p className="mt-2 text-sm text-muted">Reference: {digest.slice(0, 40)}</p>}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href="/" variant="secondary">
          Go to the home page
        </Button>
      </div>
    </main>
  );
}
