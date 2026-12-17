# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1-D4, E1-E9, F3 (34 of 39). Next: G1 (security headers, CSP).
## Works
- F1: `getChatKnowledge()` builds the chatbot's data block (site facts, next 10 events, team, contact, achievements; admin text flattened to one line, 8000 char cap). Verified: npm test, lint, tsc.
- F2: `POST /api/chat` (same-origin, 4 KB body, zod: 500 chars + 6 history turns, rate limit, Gemini `generateContent` via fetch, model from `GEMINI_MODEL`, default gemini-2.5-flash-lite). Site data sits in the system prompt; user text only as user content; replies containing the key are dropped. No Turnstile (chat is not a form).
- F3: `ChatWidget` (floating button, labelled log, Escape closes, errors in an alert, plain-text replies) on every public page, hidden on /admin. Verified: npm test 1100 pass, lint, tsc, build. Not tried live with a real Gemini key.
- E9: /admin/settings (contact email, LinkedIn, Instagram, WhatsApp; blank hides) and /admin/achievements (add, edit, delete); APIs under /api/admin/settings and /api/admin/achievements. Verified: npm test 1064 pass, lint, tsc, build. Not tried live.
- E8: /admin/team (list, add, edit, delete, order, publish/hide), photo upload to new `team-photos` bucket (migration 0007), API /api/admin/team. Verified: npm test 1027 pass, lint, tsc, build. Not run live: migration 0007 not applied.
- D2-E5 (forms, Resend notify, admin sign-in, events create/edit/delete): verified by tests, lint, tsc, build; not tried live.
- Token optimization (commits e0eb829, 582d636, c23daba): fixed per-turn load 21.8 KB -> 16.9 KB (-22%, about 1.2k tokens), measured by file sizes. Lint and tsc pass; no app code changed, so tests were not rerun.
- 6 unused skills archived in `.kiro/archive/skills` (restore with git mv); useful parts in `docs/ui-reference.md`. 3 skills stay loaded: ui-ux-pro-max, impeccable, ponytail.
- efficiency.md, vibe-rules.md and workflow.md merged into two files; 55 rules checked one by one, none missing. Always-on rules 14.1 KB -> 12.4 KB.
## In progress
- Nothing.
## Broken or blocked
- C6 manual registration test still open. Forms (D2-D4) and admin login (E1) not tried live.
