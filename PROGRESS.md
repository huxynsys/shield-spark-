# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E9, F1-F3, G1-G4 (38 of 39). Next: G5 (README, setup guide, deploy after asking).
## Works
- F2: `POST /api/chat` (same-origin, 4 KB body, zod: 500 chars + 6 history turns, rate limit, Gemini `generateContent` via fetch, model from `GEMINI_MODEL`, default gemini-2.5-flash-lite). Site data sits in the system prompt; user text only as user content; replies containing the key are dropped. No Turnstile (chat is not a form).
- G2: per-page title, description, canonical, Open Graph and Twitter tags (`pageMetadata`), robots.ts, sitemap.ts, Event JSON-LD. Lighthouse mobile on a prod build: SEO 100, accessibility 100, performance 92 (home, about); events scored 79 before the contrast fix and was not rerun. Density test: cybersecurity and cyber security in 1.2-2.0%; secondary keywords under 1.2% (reported, not padded). Light orange token changed to #EB8F62 for 4.5:1 contrast. Home page also emits Organization JSON-LD with `sameAs` from the admin-set social links.
- F3: `ChatWidget` (floating button, labelled log, Escape closes, errors in an alert, plain-text replies) on every public page, hidden on /admin. Verified: npm test 1100 pass, lint, tsc, build. Not tried live with a real Gemini key.
- Turnstile widget fix (1239bdc): it now renders in a real browser; e2e saw the test token issued and forms submit.
- G4: 375/1280 layout e2e checks, chat overlap fixed, reviewer fixes, and ux.md gaps closed (unsaved-changes warning, field hints, CTF tooltip, home FAQ, no past start dates for new events). npm test 1136 pass, lint, tsc.
- G4 security: chat replies are signed (forged history refused), chat site data cached 2 min, CSP uses a per-request nonce with no inline scripts (src/proxy.ts; all pages now dynamic). Verified: npm test 1133 pass, lint, tsc, build, e2e 50 of 52 in Chrome.
## In progress
- Nothing.
## Broken or blocked
- Admin sign-in e2e fails: ADMIN_PASSWORD in .env.local was changed (now 9 chars) but the Supabase account still has the old password. C6 manual registration test still open.
