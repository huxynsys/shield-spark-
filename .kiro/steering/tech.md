---
inclusion: always
---

# Tech

Everything must be free. Do not add anything that needs a paid plan or a card.
Note: the code still uses Firebase until spec task A1 moves it to Supabase.

## Stack (latest stable, exact versions pinned in package.json)
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS 4.
- Supabase free plan: Postgres, Auth (admins only) and Storage (event banners).
- Gemini API free tier (chatbot), Cloudflare Turnstile (free spam check) and one free email
  service (chosen at task D4, ask first).
- Deploy: localhost first, then Vercel free. A daily Vercel cron reads the database so the
  free Supabase project does not pause after a week idle.

## Libraries allowed
@supabase/supabase-js, zod, Vitest, React Testing Library, Playwright, ESLint.
Gemini, Turnstile verification and email are called with plain fetch (no SDKs).
The only approved third-party browser script is Cloudflare Turnstile, on form pages only.

## Do NOT add without asking
Any UI kit, state library, ORM, CSS-in-JS, auth library, animation library, SDK, or extra database.
Why: each one adds weight, risk and things to maintain.

## Security (see security.md for the full list)
- Secrets only in .env.local. Service-role key, Gemini key and email key are server only.
- Row Level Security on every table. The browser never writes to the database.
- All writes go through API routes that validate with zod. Admin check is server-side.
- Session cookie: httpOnly, secure, sameSite=strict. Rate-limit forms, login and chat.
- Security headers (CSP etc.). Run `npm audit` before release.

## Scalable and maintainable
- Layers: UI -> API route -> service -> repository -> Supabase. Why: one layer changes at a time.
- Small files, typed inputs and outputs, no copy-paste. Paginate lists. Index filtered columns.
- Free limits: 500 MB database, 1 GB files (cap banners near 500 KB), 5 GB traffic a month.

## Commands
- Run: `npm run dev` (http://localhost:3000)
- Test: `npm test`, `npm run test:e2e`. Check: `npm run lint`, `npx tsc --noEmit`
- Build: `npm run build`
