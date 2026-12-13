---
inclusion: always
---

# Efficiency rules (keep tokens low, keep accuracy)

## Read and edit
- Read a file's current text before editing it. Small files: rewrite whole.
- Never cat a folder or unknown file: use ls, head -c 500, wc -l, grep first. Never print binaries, lockfiles, build output.
- Don't re-read a file just written or already in context. Empty or unsaved file: say so once, move on.
- Run independent reads and commands in one batch.

## Commands and tests
- Trim output (grep, tail, silent flags). Show pass/fail, counts, error lines only.
- While working run only tests for changed files. Run full suite and build once before each commit.
- Prefer mocks. Live paid or slow calls only if mocks can't answer; state the cost first.
- Before a live test, kill the old server by port or name and confirm the port is free.

## Context
- Each always-on rules file stays under 3 KB. Long guidance goes in files that load only when relevant.
- Cite path:line, don't paste code. State each fact once (README or spec) and link to it.
- When a task ends or the chat is long, suggest a fresh chat with a 5-line handoff: goal, state, next step, key files, open questions.

## Safety and retries
- Check versions and official docs once before installing or calling an API. Never guess field names.
- Commit by naming files, never git add -A. Check the staged list for secrets.
- One agent session at a time on the same files.
- Same problem fails twice: stop, 3-line summary, two options.
- Ambiguous: ask one short question.

## Reporting
- After each task: 1-3 lines (what changed, what was verified, commit hash). No recap tables, no repeated results.
- Say "done" or "should work" only after checking, and name the check.
