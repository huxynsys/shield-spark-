# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E9, F1-F3, G1-G2 (35 of 39). Next: G3 blocked on admin login (see below).
## Works
- F2: `POST /api/chat` (same-origin, 4 KB body, zod: 500 chars + 6 history turns, rate limit, Gemini `generateContent` via fetch, model from `GEMINI_MODEL`, default gemini-2.5-flash-lite). Site data sits in the system prompt; user text only as user content; replies containing the key are dropped. No Turnstile (chat is not a form).
- G2: per-page title, description, canonical, Open Graph and Twitter tags (`pageMetadata`), robots.ts, sitemap.ts, Event JSON-LD. Lighthouse mobile on a prod build: SEO 100, accessibility 100, performance 92 (home, about); events scored 79 before the contrast fix and was not rerun. Density test: cybersecurity and cyber security in 1.2-2.0%; secondary keywords under 1.2% (reported, not padded). Light orange token changed to #EB8F62 for 4.5:1 contrast. Home page also emits Organization JSON-LD with `sameAs` from the admin-set social links.
- G1: CSP and hardening headers from `next.config.ts` (Turnstile only third party; `unsafe-inline` scripts, no nonce, to keep pages static). `npm run scan-build` checks secrets are absent from `.next/static`. `npm audit`: 0 vulnerabilities. Headers seen live on `next start`. Forms with Turnstile not tried in a browser under the CSP.
- F3: `ChatWidget` (floating button, labelled log, Escape closes, errors in an alert, plain-text replies) on every public page, hidden on /admin. Verified: npm test 1100 pass, lint, tsc, build. Not tried live with a real Gemini key.
- Turnstile widget fix (1239bdc): it now renders in a real browser; e2e saw the test token issued and forms submit.
- G4 (in progress): 375/1280 e2e layout checks pass (no overflow, one h1, labelled fields, focus ring); chat button/panel overlap fixed; reviewer bug fixed (long replies broke chat history). npm test 1122 pass, lint, tsc.
## In progress
- G4: list the unfixed reviewer findings for the user (forged model turns, knowledge cache, CSP unsafe-inline).
## Broken or blocked
- G3: e2e suite in tests/e2e (visitor, forms, chatbot, admin; laptop 1280 and phone). 30 of 32 pass. The admin sign-in test fails because Supabase rejects ADMIN_EMAIL/ADMIN_PASSWORD from .env.local (invalid_credentials). Fix the credentials or run `npm run create-admin`, then rerun `npm run test:e2e`.
- C6 manual registration test still open. Admin login (E1) not tried live with valid credentials.
