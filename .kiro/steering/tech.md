---
inclusion: always
---

# Tech

Everything must be free. Do not add anything that needs a paid plan or a card.

## Stack (install the latest stable, then pin exact versions in package.json)
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS. The team knows JS/TS.
- Firebase free Spark plan: Firestore (data) and Firebase Auth (admin login).
- Gemini API free tier for the chatbot (later, nice-to-have).
- Deploy: localhost first, then Vercel free at the end.

## Libraries allowed
- firebase (client), firebase-admin (server only), zod (input validation).
- Vitest, React Testing Library, Playwright (tests).
- ESLint, Prettier (come with the setup).

## Do NOT add without asking
Any UI kit, state library, ORM, CSS-in-JS, auth library, email service,
or extra database. Why: each one adds weight, risk and things to maintain.

## Security rules (strict)
- Secrets only in .env.local (git-ignored). Never in code, logs or the browser.
  Only NEXT_PUBLIC_ variables may reach the browser, and only Firebase web config.
- firebase-admin and service account keys are used only in server code.
- Firestore rules: deny all client writes. All writes go through API routes.
- Validate every input with zod on the server. Never trust the client.
- Admin check happens on the server (verified session cookie + admin claim).
- Session cookie: httpOnly, secure, sameSite=strict.
- Rate-limit write and login routes. Send security headers (CSP, etc.).
- Never build queries from raw strings. Escape all output (React does by default;
  never use dangerouslySetInnerHTML).
- Run `npm audit` before the demo. Error messages must not leak internals.

## Scalable and maintainable
- Layers: UI -> API route -> service -> repository -> Firestore.
  Why: swapping the database or adding features touches one layer only.
- Small files, one job each, typed inputs and outputs, no copy-paste.
- Paginate list queries. Index fields we filter on.

## Commands
- Run: `npm run dev` (http://localhost:3000)
- Test: `npm test` (Vitest), `npm run test:e2e` (Playwright)
- Lint and types: `npm run lint`, `npx tsc --noEmit`
- Build: `npm run build`
