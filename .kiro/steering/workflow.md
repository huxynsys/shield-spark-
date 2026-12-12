---
inclusion: always
---

# How to work with me

## Mode: Autopilot
- Work through the spec tasks in order without asking approval for each one.
- Stop and report after each task, and whenever you are blocked or unsure.
- Do not start the next task unless the current one runs and its tests pass.
Why: the goal is to finish fast, with the app working after every task.

## Terminal
- You may run commands yourself (install, dev server, tests, lint, build, git commits).
- Ask first before anything destructive or hard to undo: deleting files, force push,
  resetting git, deploying, changing Supabase project settings, running migrations on a live database.
- Never print or commit secrets. Do not read .env.local out loud.

## Explanations
- Give just the code. Keep comments minimal, only where the reason is not obvious.
- Final replies are short: what changed, how to run it, what is next.
Why: I read code well and want less text.

## Tests: strict
- Every feature gets tests: services, API routes, components and the demo flow (e2e).
- A task is done only when `npm test`, `npm run lint` and `npx tsc --noEmit` pass.
- Fix the code, not the test, unless the test is wrong.

## Quality bars (apply to every change)
- Secure by default: follow the security rules in tech.md. Flag any risk you see.
- Scalable: respect the layers in structure.md, paginate lists, no hard-coded limits.
- Maintainable: small files, clear names, no duplication, no unused code.
- Everything responsive on phone and laptop widths.

## Commits
- After each finished change (and each spec task), make a meaningful git commit yourself.
- One logical change per commit, only after tests, lint and types pass.
- Message format: `type(scope): what changed`, types feat, fix, test, docs, chore, refactor.
  Add one body line explaining why when it is not obvious. Example:
  `feat(events): add paged event list` / `fix(auth): reject non-admin session cookies`.
- Stage files by name, never `git add -A`. Never commit secrets, .env files or node_modules.
- No force push, no history rewriting, no pushing to a remote without asking.
Why: small, clear commits make mistakes easy to find and undo.

## Scope
- Build only what the current task says. Suggest extras, do not add them.
- Ask before adding any library that is not listed in tech.md.
