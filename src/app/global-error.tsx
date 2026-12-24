"use client";

/**
 * Last resort when the root layout itself fails. It renders its own document without the site styles,
 * so it uses a few inline styles. Like error.tsx, it never shows the error.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#0b0b0f", color: "#ffffff", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "1rem" }}>
        <main>
          <h1 style={{ fontSize: "1.75rem" }}>Something went wrong</h1>
          <p style={{ color: "#a7adb8" }}>ShieldSpark could not load. Please try again in a moment.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: 44, padding: "0 1.5rem", borderRadius: 9999, border: 0, background: "#ff9a52", color: "#0b0b0f", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
