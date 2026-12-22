# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E9, F1-F3, G1-G4 (38 of 39). Next: G5 (README, setup guide, deploy after asking).
## Works
- Audit fixes (card focus ring, reduced motion, solid headlines, 70ch About copy); lint, tsc, build pass, npm test 1146 of 1149 (3 EventForm timeouts under load, pass alone). Home critique fixes (022a00d, d05ff5e): logo and "Start here" in hero, events first, team strip, sample events deleted from the database. Verified: lint, tsc, build, npm test 1148 of 1149 (the EventForm timeout passed alone). Gradient headline left as in design.md.
- G2: per-page title, description, canonical, Open Graph and Twitter tags (`pageMetadata`), robots.ts, sitemap.ts, Event JSON-LD. Lighthouse mobile on a prod build: SEO 100, accessibility 100, performance 92 (home, about); events scored 79 before the contrast fix and was not rerun. Density test: cybersecurity and cyber security in 1.2-2.0%; secondary keywords under 1.2% (reported, not padded). Light orange token changed to #EB8F62 for 4.5:1 contrast. Home page also emits Organization JSON-LD with `sameAs` from the admin-set social links.
- F3: `ChatWidget` (floating button, labelled log, Escape closes, errors in an alert, plain-text replies) on every public page, hidden on /admin. Verified: npm test 1100 pass, lint, tsc, build. Not tried live with a real Gemini key.
- Turnstile widget fix (1239bdc): it now renders in a real browser; e2e saw the test token issued and forms submit.
- G4: 375/1280 layout e2e checks, chat overlap fixed, reviewer fixes, and ux.md gaps closed (unsaved-changes warning, field hints, CTF tooltip, home FAQ, no past start dates for new events). npm test 1136 pass, lint, tsc.
- G4 security: chat replies are signed (forged history refused), chat site data cached 2 min, CSP uses a per-request nonce with no inline scripts (src/proxy.ts; all pages now dynamic). Verified: npm test 1133 pass, lint, tsc, build, e2e 50 of 52 in Chrome.
- Security hardening (outside the spec, user request): sign-out revokes the Supabase session (4f74db4), Dependabot + CI workflow (863f4e9, clean npm ci + build with dummy env passed locally; not run on GitHub yet), error pages (72586f4), zod checks on database rows (this commit). npm test 1145 pass, lint, tsc, build.
- Chat fix: default Gemini model was retired (404); now gemini-3.5-flash-lite (a57b555). Verified with a direct API call (200) and npm test 1149 pass, lint, tsc. Not tried in the running app.
## In progress
- Admin activity log: table + 6-month purge committed (ee91830, 8 SQL tests pass locally, not applied live). Uncommitted: repository, service, route hooks; still to do: sign-in/out, daily purge, admin page, tests, then ask before the live migration. Security items 2 and 5 waiting.
## Broken or blocked
- Admin sign-in e2e fails: ADMIN_PASSWORD in .env.local was changed (now 9 chars) but the Supabase account still has the old password. C6 manual registration test still open.
