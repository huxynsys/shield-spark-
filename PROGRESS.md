# Progress
Spec: `shieldspark-site`. Groups A and B done (A1-A4, B1-B6). Next: C1 (/events with Upcoming and Past), waiting for "go".
## Works
- B6: `npm test` (363 tests, 37 files), `npm run lint`, `npx tsc --noEmit`, `npm run build` passed after the last edit.
- /collaborations screenshots at 375px and 1280px on a production server: four sections, active nav link, no overflow seen.
- One h1, no heading deeper than h3, description under 160 characters, no admin link (tests).
## In progress
- Nothing.
## Broken or blocked
- No "previous collaborations" section: nothing to show yet (idea.md says "when available"). Send details to add it.
- The inquiry form is task D3; until then the page links to /contact. /events and /contact still return 404.
- Never run against a real Supabase project: create it, run migrations 0001 and 0002, fill `.env.local`.
- Keyword rule for secondary keywords undecided (G2). idea.md uncommitted; `.kiroignore` is yours to create.
