# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C5. Next: C6 (Turnstile widget and registration form), waiting for "go" and a fixed Turnstile secret.
## Works
- C5: 534 tests, lint, tsc, build pass. Live HTTP on `next start`: 404 bad id, 403 cross-site, 415 wrong type, 400 bad JSON, 400 field errors, 405 GET; no personal data in the server log.
- Your Supabase project is working: /events listed a real event, and the rate limit function ran (a valid-fields request got past it). All 5 migrations are applied.
- `.kiroignore` committed (20 lines).
## In progress
- Nothing.
## Broken or blocked
- TURNSTILE_SECRET_KEY in .env.local is rejected by Cloudflare ("invalid-input-secret"): replace it with the widget's Secret key (not the Site key) from the Cloudflare Turnstile dashboard. Until then registration answers 503.
- No registration has been saved live yet (needs a real Turnstile token from the C6 widget).
