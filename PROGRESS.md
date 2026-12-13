# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1. Next: C2 (/events/[id]), waiting for "go".
## Works
- C1 checks passed before commit 9ae8987: 386 tests, lint, tsc, build; production server showed anchors, noindex on paged views.
- `.kiro/steering/efficiency.md` added (3ec3772, 1.7 KB); docs only, no tests run.
## In progress
- Nothing.
## Broken or blocked
- Open question: is the 3 KB always-on limit per file or total? Always-on files total 13.6 KB (largest 2.3 KB).
- Event cards link to /events/[id] (404 until C2); /contact 404 until D2.
- Never run against a real Supabase project: create it, run migrations 0001 and 0002, fill `.env.local`.
- Category filter and .ics calendar link not in the task list; secondary keyword density rule undecided (G2). `.kiroignore` is yours to create.
