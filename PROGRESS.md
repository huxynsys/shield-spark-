# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C4. Next: C5 (POST /api/events/[id]/registrations), waiting for "go".
## Works
- C4: full suite, lint, tsc, build passed. `npm run test:sql` (local Docker): 5 migrations, 19 + 11 checks, race of 20 hits at limit 5 allowed exactly 5.
- Turnstile request format checked live against Cloudflare's public dummy secrets: pass case returned success true, fail case returned success false.
## In progress
- Nothing.
## Broken or blocked
- Migrations `0004_register_function.sql` and `0005_rate_limits.sql` are NOT yet run in your Supabase SQL editor; registration and rate limits need both.
- Your real Turnstile keys were not used or read; the widget (C6) needs the site key and a domain allowed in the Cloudflare dashboard.
- `.kiroignore` is still empty and untracked (content was given in chat).
