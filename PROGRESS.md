# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C3. Next: C4 (rate limiter and Turnstile check), waiting for "go".
## Works
- C3: full suite, lint, tsc, build passed. `npm run test:sql` (local Docker Postgres): 4 migrations, 19 checks, race of 12 people for 3 spots gave exactly 3.
- Seed already inserted sample events into your Supabase project (the seed reports they exist), so 0001-0003 are applied there.
## In progress
- Nothing.
## Broken or blocked
- `supabase/migrations/0004_register_function.sql` is NOT yet run in your Supabase SQL editor; registration fails there until you run it.
- Nothing has read events from your live project through the website yet (needs `npm run dev` check).
- `.kiroignore` is still empty and untracked (content was given in chat).
