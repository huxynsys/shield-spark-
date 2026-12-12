# Progress
Spec: `shieldspark-site`. A1-A4, B1-B6, C1 done. Next: C2 (/events/[id] detail page), waiting for "go".
## Works
- C1: `npm test` (386 tests, 40 files), `npm run lint`, `npx tsc --noEmit`, `npm run build` passed after the last edit.
- `next start`: /events has `id="upcoming"` and `id="past"` sections; first page has no robots tag; `?upcoming=abc` has `noindex, follow`; title "Events | ShieldSpark".
- 375px screenshot with no database: both sections show the short error message, no broken page.
- Bad or edited page positions fall back to the first page; one list failing leaves the other working (tests).
## In progress
- Nothing.
## Broken or blocked
- Event cards link to /events/[id], which returns 404 until C2. /contact returns 404 until D2.
- Never run against a real Supabase project: create it, run migrations 0001 and 0002, fill `.env.local`.
- Category filter and "Add to calendar" (.ics) are not in the task list yet. Say if you want them.
- Keyword rule for secondary keywords undecided (G2). `.kiroignore` is yours to create.
