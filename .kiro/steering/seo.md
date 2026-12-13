---
inclusion: fileMatch
fileMatchPattern: "src/app/**"
---

# SEO rules

Why: students find events through search, so public pages must be crawlable, fast and
shareable. Use only free, built-in Next.js features.
## Rendering
- Public pages render on the server (full HTML for crawlers), with ISR (`revalidate`).
## Metadata (Next.js Metadata API)
- Every public page exports `generateMetadata` with a unique title (under 60 chars)
  and description (under 160 chars). Event pages use the event title, date and place.
- Set `metadataBase`, a canonical URL per page, and Open Graph + Twitter card tags
  (title, description, image: the shield logo on dark, in `public/`).
## Crawl files
- `app/robots.ts`: allow public pages, disallow /admin and /api, link the sitemap.
  Admin pages also set `robots: { index: false, follow: false }`.
- `app/sitemap.ts`: list the home page, /events and every upcoming event URL.
## Structured data
- Event pages include JSON-LD of type `Event` (name, startDate, location, description,
  eventStatus, organizer ShieldSpark). Build it as an object and serialize with
  JSON.stringify, then replace `<` with `\u003c` so user text cannot break out of the script tag.
## Keywords and density (site-wide, target 1.2% to 2.0% per keyword)
- Primary: "cybersecurity", "cyber security". Secondary: "CTF", "Capture The Flag",
  "ethical hacking", "penetration testing", "cybersecurity workshops", "cybersecurity webinars",
  "student community", "infosec". Edit this list here only; the test reads it.
- Density = occurrences of the phrase / total words of visible text x 100, counted across ALL
  static pages together (/, /about, /team, /collaborations, /contact, /events intro), not per page.
  Over 2.0% is stuffing and fails. Under 1.2% fails.
- If a secondary keyword cannot reach 1.2% without forced repetition, report it to the user. Never pad.
- Event pages hold short admin text: primary keywords in title, description and one sentence only.
- Place keywords naturally (title, description, h1, first paragraph, headings, alt text).
  Write for people first and never repeat a phrase just to hit a number.
- A Vitest test renders the static pages, counts density site-wide, and fails outside the range.
## Content and markup
- One `<h1>` per page, headings in order. Use h1 to h3 only; h4 only if truly needed;
  never h5 or h6. Style with Tailwind classes, not by picking a heading level.
  Use semantic landmarks and descriptive link text.
- Readable URLs (`/events/<id>-<slug>`). Not-found pages return a real 404.
- Images use `next/image` with width, height and alt text. Fonts use `next/font`.
## Performance
- Target Lighthouse SEO 95+ and Performance 90+ on mobile. No third-party scripts without asking (approved: Turnstile, form pages only).
