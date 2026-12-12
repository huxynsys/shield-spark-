# Progress
Spec: `shieldspark-site` (replaces the demo spec). Next: task A1 (Supabase foundation), waiting for "go".
## Works
- Demo-spec tasks 1-4 and 6 code is in place: `npm test` (97 tests), `npm run lint`, `npx tsc --noEmit`, `npm run build` passed after removing gsap.
- Navbar has no admin link (test). gsap, @gsap/react and SplitText removed (4248d93).
- Plan files rewritten for Supabase, full site, Turnstile on all public forms, admin-editable content, email notice from every form. Docs only; not run.
## In progress
- Nothing. Code still uses Firebase until task A1.
## Broken or blocked
- A1 needs your approval to add `@supabase/supabase-js` and remove firebase packages, plus a free Supabase project and `.env.local`.
- Later you need: Cloudflare Turnstile keys, a Gemini key, and a choice of free email service (task D4).
- idea.md has your uncommitted edits. `.kiroignore` must be created by you.
