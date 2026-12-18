# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E9, F1-F3, G2 (36 of 39). Next: G3 blocked on admin login (see below).
## Works
- F1: `getChatKnowledge()` builds the chatbot's data block (site facts, next 10 events, team, contact, achievements; admin text flattened to one line, 8000 char cap). Verified: npm test, lint, tsc.
- F2: `POST /api/chat` (same-origin, 4 KB body, zod: 500 chars + 6 history turns, rate limit, Gemini `generateContent` via fetch, model from `GEMINI_MODEL`, default gemini-2.5-flash-lite). Site data sits in the system prompt; user text only as user content; replies containing the key are dropped. No Turnstile (chat is not a form).
- G2: per-page title, description, canonical, Open Graph and Twitter tags (`pageMetadata`), robots.ts, sitemap.ts, Event JSON-LD. Lighthouse mobile on a prod build: SEO 100, accessibility 100, performance 92 (home, about); events scored 79 before the contrast fix and was not rerun. Density test: cybersecurity and cyber security in 1.2-2.0%; secondary keywords under 1.2% (reported, not padded). Light orange token changed to #EB8F62 for 4.5:1 contrast. Home page also emits Organization JSON-LD with `sameAs` from the admin-set social links.
- G1: CSP and hardening headers from `next.config.ts` (Turnstile only third party; `unsafe-inline` scripts, no nonce, to keep pages static). `npm run scan-build` checks secrets are absent from `.next/static`. `npm audit`: 0 vulnerabilities. Headers seen live on `next start`. Forms with Turnstile not tried in a browser under the CSP.
- F3: `ChatWidget` (floating button, labelled log, Escape closes, errors in an alert, plain-text replies) on every public page, hidden on /admin. Verified: npm test 1100 pass, lint, tsc, build. Not tried live with a real Gemini key.
- E9: /admin/settings (contact email, LinkedIn, Instagram, WhatsApp; blank hides) and /admin/achievements (add, edit, delete); APIs under /api/admin/settings and /api/admin/achievements. Verified: npm test 1064 pass, lint, tsc, build. Not tried live.
- E8: /admin/team (list, add, edit, delete, order, publish/hide), photo upload to new `team-photos` bucket (migration 0007), API /api/admin/team. Verified: npm test 1027 pass, lint, tsc, build. Not run live: migration 0007 not applied.
## In progress
- Nothing.
## Broken or blocked
- G3: e2e suite in tests/e2e (visitor, forms, chatbot, admin; laptop 1280 and phone). 30 of 32 pass. The admin sign-in test fails because Supabase rejects ADMIN_EMAIL/ADMIN_PASSWORD from .env.local (invalid_credentials). Fix the credentials or run `npm run create-admin`, then rerun `npm run test:e2e`.
- C6 manual registration test still open. Forms (D2-D4) and admin login (E1) not tried live.
