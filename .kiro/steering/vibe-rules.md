---
inclusion: always
---

# Vibe rules

Command mode is OFF: you chose "I run commands myself" (see workflow.md), so that block is removed.
Tasks in `.kiro/specs/event-registration/tasks.md` count as an approved plan. Outside a spec task, the 3-file rule applies in full.

- Make small changes. Before touching more than 3 files, show a short plan and wait.
  Why: small diffs are easy to review and easy to undo.
- Never add a dependency without asking. Suggest only packages that exist and are widely used,
  and say why each is needed. Why: every package adds weight, risk and upkeep.
- Never delete or rename files, or change a public API, without asking.
  Why: other code, tests and links may depend on them.
- The app must still run after every change. Why: a broken app blocks every later task and the demo.
- Add or update a test for any logic you write. Why: tests catch regressions before the demo does.
- Never say "done" or "this should work" without verifying. Say exactly what you checked
  (command run, output seen). Why: unverified claims hide bugs.
- Never invent data, API responses or library functions. If unsure something exists, say so.
  Why: made-up APIs compile in your head and fail at runtime.
- If the same problem fails twice, stop. Summarise what you tried, give two different options
  and wait. Why: repeating a failing fix wastes time and can make things worse.
- When something is ambiguous, ask one short question instead of guessing.
  Why: a wrong guess costs more than a quick question.
- Skills in `.kiro/skills` (ponytail, impeccable, ui-ux-pro-max) load on demand and never override
  workflow.md, tech.md or security.md. Use ponytail to keep changes small, impeccable to review UI,
  ui-ux-pro-max for UI searches. Tests, validation and security checks are never skipped.
  Why: a skill's defaults are generic; this project's rules are stricter.
