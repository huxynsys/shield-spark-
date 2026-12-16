# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E4 (26 of 39). Next: E5 (edit and delete events with confirmation).
## Works
- E4: /admin/events list (paged, 20) and /admin/events/new form (times entered in the site time zone, sent as UTC). Verified: npm test 878 pass, lint, tsc, build. Not tried in a browser or live.
- E3: POST /api/admin/events (multipart, admin only), banner checks by file signature (JPEG/PNG/WebP, 500 KB, random name), migration 0006 bucket. Verified: npm test 848 pass, lint, tsc, build. Not run live: migration 0006 not applied, test:sql needs Docker (not running).
- E2: /admin/login, guarded (panel) layout + dashboard stub, public nav/footer hidden on /admin, noindex. Verified: npm test 821 pass, lint, tsc, build. Not tried in a browser.
- E1: npm run create-admin (dry run by default), POST/DELETE /api/admin/session (Turnstile, login rate limit, __Host- cookie), requireAdmin(). Verified: npm test 799 pass, lint, tsc, build. Not run against live Supabase yet.
- D2-D4 (contact, collaboration, Resend notify): verified npm test 770 pass, lint, tsc, build. No live email sent yet: needs EMAIL_API_KEY and NOTIFY_TO_EMAIL in .env.local.
- Token optimization (commits e0eb829, 582d636, c23daba): fixed per-turn load 21.8 KB -> 16.9 KB (-22%, about 1.2k tokens), measured by file sizes. Lint and tsc pass; no app code changed, so tests were not rerun.
- 6 unused skills archived in `.kiro/archive/skills` (restore with git mv); useful parts in `docs/ui-reference.md`. 3 skills stay loaded: ui-ux-pro-max, impeccable, ponytail.
- efficiency.md, vibe-rules.md and workflow.md merged into two files; 55 rules checked one by one, none missing. Always-on rules 14.1 KB -> 12.4 KB.
## In progress
- Nothing.
## Broken or blocked
- C6 manual registration test still open. Forms (D2-D4) and admin login (E1) not tried live.
- Suggest a fresh chat before E5: this chat is very long. State is in git, this file and tasks.md.
