# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1 (23 of 39). Next: E2 (login page and admin layout).
## Works
- E1: npm run create-admin (dry run by default), POST/DELETE /api/admin/session (Turnstile, login rate limit, __Host- cookie), requireAdmin(). Verified: npm test 799 pass, lint, tsc, build. Not run against live Supabase yet.
- D4 (Resend): notify() on all three forms, failure never loses data. Verified: npm test 770 pass, lint, tsc, build. No live email sent yet: needs EMAIL_API_KEY and NOTIFY_TO_EMAIL in .env.local.
- D3: collaboration form on /collaborations (reuses MessageForm). Verified: npm test 757 pass, lint, tsc, build. Not tried in a browser.
- D2 (be7ec6d): /contact page, MessageForm, form-client. Verified: npm test 757 pass, lint, tsc, build pass. Not tried in a browser.
- Token optimization (commits e0eb829, 582d636, c23daba): fixed per-turn load 21.8 KB -> 16.9 KB (-22%, about 1.2k tokens), measured by file sizes. Lint and tsc pass; no app code changed, so tests were not rerun.
- 6 unused skills archived in `.kiro/archive/skills` (restore with git mv); useful parts in `docs/ui-reference.md`. 3 skills stay loaded: ui-ux-pro-max, impeccable, ponytail.
- efficiency.md, vibe-rules.md and workflow.md merged into two files; 55 rules checked one by one, none missing. Always-on rules 14.1 KB -> 12.4 KB.
- Two stop hooks merged into `finish-turn` (active from the next session; the old ones still run this session).
## In progress
- Nothing.
## Broken or blocked
- C6 manual registration test still open. 
- Suggest a fresh chat before D3: this chat is very long. State is in git, this file and tasks.md.
