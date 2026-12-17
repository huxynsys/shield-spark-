# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E6 (28 of 39). Next: E7 (registrations view and CSV export).
## Works
- E6: /admin/inbox (paged 20, All/Unread filter, mark read/unread via PATCH /api/admin/messages/[id]). Verified: npm test 954 pass, lint, tsc, build. Not tried live.
- E5: edit (PATCH) and delete (DELETE, confirm step) at /admin/events/[id]; replaced or removed banners are deleted from storage. Verified: npm test 922 pass, lint, tsc, build. Not tried live.
- D2-E4 (forms, Resend notify, admin sign-in, event list and create): verified by tests, lint, tsc, build; not tried live.
- E3: POST /api/admin/events (multipart, admin only), banner checks by file signature (JPEG/PNG/WebP, 500 KB, random name), migration 0006 bucket. Verified: npm test 848 pass, lint, tsc, build. Not run live: migration 0006 not applied, test:sql needs Docker (not running).
- Token optimization (commits e0eb829, 582d636, c23daba): fixed per-turn load 21.8 KB -> 16.9 KB (-22%, about 1.2k tokens), measured by file sizes. Lint and tsc pass; no app code changed, so tests were not rerun.
- 6 unused skills archived in `.kiro/archive/skills` (restore with git mv); useful parts in `docs/ui-reference.md`. 3 skills stay loaded: ui-ux-pro-max, impeccable, ponytail.
- efficiency.md, vibe-rules.md and workflow.md merged into two files; 55 rules checked one by one, none missing. Always-on rules 14.1 KB -> 12.4 KB.
## In progress
- Nothing.
## Broken or blocked
- C6 manual registration test still open. Forms (D2-D4) and admin login (E1) not tried live.
- Suggest a fresh chat before E7: this chat is very long. State is in git, this file and tasks.md.
