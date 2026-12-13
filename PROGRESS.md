# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C2. Next: C3 (register_for_event function), waiting for "go" and a working seed.
## Works
- Last full run: 410 tests, lint, tsc, build passed (commits 7448728 grants migration, 4b0d22d seed errors, 29fdbb2 plan, 1dd8b4f steering).
- `.env.local` has all 12 names set (checked names only, not values). Seed dry run lists 4 sample events.
- Plan now has C7 (category filter) and C8 (.ics link); keyword density is site-wide (seo.md); 3 KB limit is per file.
## In progress
- Nothing.
## Broken or blocked
- Live seed fails with "permission denied for table events" until you run `supabase/migrations/0003_grants.sql` in the SQL editor (0001 and 0002 first if not run).
- `.kiroignore` exists but is empty (0 lines); content was given in chat. Untracked.
- Never verified against the live database yet: no read or insert has succeeded.
