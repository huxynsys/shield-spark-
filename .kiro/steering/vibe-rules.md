---
inclusion: always
---

# Vibe rules

## Change safely
- Small changes. Outside a spec task, before touching more than 3 files show a short plan and wait. Why: small diffs are easy to review and undo.
- Build only what the current task says. Suggest extras, do not add them.
- Never add a dependency without asking (unless tech.md lists it). Suggest only packages that exist and are widely used, say why each is needed, and check the version and official docs once before installing or calling an API. Why: every package adds weight, risk and upkeep.
- Never delete or rename files, or change a public API, without asking. Why: code, tests and links depend on them.
- Never invent data, API responses, library functions or field names. If unsure it exists, say so or check the docs.

## When stuck
- Same problem fails twice: stop, give a 3-line summary of what was tried and two different options, then wait.
- Ambiguous: ask one short question instead of guessing.
- One agent session at a time on the same files.

## Keep context small
- Read a file's current text before editing it (small files: rewrite whole). Do not re-read a file just written or already in context. If a file is empty or unsaved, say so once and move on.
- Never cat a folder or an unknown file: use ls, head -c 500, wc -l or grep first. Never print binaries, lockfiles or build output.
- Trim command output to pass/fail, counts and error lines. Run independent commands in one batch.
- Prefer mocks. Use live paid or slow calls only when mocks cannot answer, and state the cost first. Before a live test, kill the old server by port and confirm the port is free.
- Cite path:line instead of pasting code. State each fact once (README or spec).
- Each always-on rules file stays under 3 KB. Long guidance goes in files that load only when relevant (design.md, ux.md, seo.md, docs/).

## Skills
- Skills in `.kiro/skills` (ponytail, impeccable, ui-ux-pro-max) load on demand and never override workflow.md, tech.md or security.md. Ponytail keeps changes small, impeccable reviews UI, ui-ux-pro-max answers UI searches. Tests, validation and security checks are never skipped.
