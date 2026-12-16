---
inclusion: always
---

# How to work with me

## Mode and terminal
- Autopilot: work through `.kiro/specs/shieldspark-site/tasks.md` in order without asking approval per task. The tasks are the approved plan.
- Stop and report after each task, and whenever you are blocked or unsure. Start the next task only when the current one runs and its checks pass.
- You may run commands yourself (install, dev server, tests, lint, build, git commits). Ask first before anything destructive or hard to undo: deleting or renaming files, force push, resetting git, deploying, changing Supabase settings, running migrations on a live database.
- Never print or commit secrets. Do not read .env.local out loud.

## Done means verified
- Done only when `npm test`, `npm run lint` and `npx tsc --noEmit` pass. Never say "done" or "should work" without checking, and name the check (command, output).
- Every feature gets tests (services, API routes, components, the e2e flow); any logic you write gets one. Fix the code, not the test, unless the test is wrong.
- While working run only the tests for changed files. Run the full suite and the build once before each commit. The app must still run after every change.
Why: unverified claims hide bugs, and a broken app blocks every later task.

## Commits
- One meaningful commit per finished change or task, after checks pass: `type(scope): what changed` (feat, fix, test, docs, chore, refactor) plus one line of why when not obvious.
- Stage files by name, never `git add -A`. Check the staged list for secrets, .env files and node_modules.
- No force push, history rewriting or push to a remote without asking.

## Quality bars
- Secure by default (security.md, tech.md), scalable (layers in structure.md, paginate lists), maintainable (small files, no duplication, no unused code), responsive on phone and laptop.

## Reporting
- Just the code, minimal comments. After each task reply in 1 to 3 lines: what changed, what was verified, the commit hash. No recap tables, no repeated results.
- When a task ends or the chat gets long, suggest a fresh chat with a 5-line handoff: goal, state, next step, key files, open questions.
