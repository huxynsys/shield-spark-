# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E7 (29 of 39). Next: E8 (team members: add, edit, delete, photo, order, publish).
## Works
- E7: /admin/registrations (pick event, paged 25) and CSV export GET /api/admin/events/[id]/registrations (formula-safe cells, BOM, no-store). Verified: npm test 987 pass, lint, tsc, build (first build hit a font download error, retry passed). Not tried live.
- E6: /admin/inbox (paged 20, All/Unread filter, mark read/unread via PATCH /api/admin/messages/[id]). Verified: npm test 954 pass, lint, tsc, build. Not tried live.
- D2-E5 (forms, Resend notify, admin sign-in, events create/edit/delete): verified by tests, lint, tsc, build; not tried live.
- E3: POST /api/admin/events (multipart, admin only), banner checks by file signature (JPEG/PNG/WebP, 500 KB, random name), migration 0006 bucket. Verified: npm test 848 pass, lint, tsc, build. Not run live: migration 0006 not applied, test:sql needs Docker (not running).
- Token optimization (commits e0eb829, 582d636, c23daba): fixed per-turn load 21.8 KB -> 16.9 KB (-22%, about 1.2k tokens), measured by file sizes. Lint and tsc pass; no app code changed, so tests were not rerun.
- 6 unused skills archived in `.kiro/archive/skills` (restore with git mv); useful parts in `docs/ui-reference.md`. 3 skills stay loaded: ui-ux-pro-max, impeccable, ponytail.
- efficiency.md, vibe-rules.md and workflow.md merged into two files; 55 rules checked one by one, none missing. Always-on rules 14.1 KB -> 12.4 KB.
## In progress
- Nothing.
## Broken or blocked
- C6 manual registration test still open. Forms (D2-D4) and admin login (E1) not tried live.
- Suggest a fresh chat before E8: this chat is very long. State is in git, this file and tasks.md.
