# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E9, F1-F3, G1-G5 (39 of 39). Deploy to Vercel is live at shieldsparkcia.vercel.app.
## Works
- User request (outside the spec): registration asks for LinkedIn, student or professional, university or organization, and a CNIC when the event asks (0d8e7a6); collaborative events with partner name and external link, no on-site form (f6e2996); admin sidebar, dashboard overview, shared headers, tables and empty states (a44d5d6); images up to 700 KB; achievements as milestone, shield, award or certificate with details, giver, date and a required picture (4a45aaf). Verified: npm test 1267 pass, lint, tsc, build, impeccable detect clean. Not seen in a browser (needs the migrations below).
- Home hero: big centred transparent shield logo (0491522), SHIELD SPARK headline; About: founders and leadership (b2079ed; tests, lint, tsc, build pass; not seen in a browser). Accent orange #F05207 (single shade; 3.2:1 on cards, not seen in a browser). Audit fixes (card focus ring, reduced motion, solid headlines, 70ch About copy) and Home critique fixes (022a00d, d05ff5e), critique closed. Full-site polish: phone section spacing (24ddfd4); local time zone set to Asia/Karachi (Vercel still needs it). Verified: npm test, lint, tsc, build, screenshots at 1440 and 390. Data to fix in admin: email ends ".con", 999 spots. Light theme preview (/home-light) removed at owner request.
- Home cyber section (user request): hooded faceless figure, dot world map with simulated suspicious activity, terminal signs. Verified: npm test 1270 pass, lint, tsc; not seen in a browser.
- Sitewide floating security labels in the page margins (md and up) and a plain world map behind the Hero logo (user request). Verified: npm test 1271 pass, lint, tsc, screenshots at 1536 and 390.
- G2: per-page metadata, robots.ts, sitemap.ts, Event JSON-LD. Lighthouse mobile: SEO 100, accessibility 100, performance 92 (home, about). Secondary keywords under 1.2% (reported, not padded).
- F3: `ChatWidget` on every public page, hidden on /admin. Model gemini-3.5-flash-lite (a57b555); direct API call 200, not tried in the running app.
- G4: 375/1280 layout e2e checks, ux.md gaps closed, Turnstile renders in a real browser (1239bdc). Signed chat replies, per-request CSP nonce (src/proxy.ts).
- Security hardening (user request): sign-out revokes the session (4f74db4), Dependabot + CI (863f4e9, not run on GitHub yet), error pages (72586f4), zod checks on database rows.
## In progress
- Admin activity log: table + 6-month purge committed (ee91830, not applied live). Still to do: repository, service, route hooks, sign-in/out, daily purge, admin page, tests. Security items 2 and 5 waiting.
## Broken or blocked
- Migrations 0009, 0010 and 0011 are not applied to the live database (0011 constraint-name clash fixed in 0f26e8a, not re-run yet). Until they are, pages that read events or registrations fail. `npm run test:sql` not run (Docker was not running).
- Admin sign-in e2e fails: ADMIN_PASSWORD in .env.local differs from the Supabase account password. C6 manual registration test still open.
