# ShieldSpark
Website of a student cybersecurity community (Learn | Build | Secure | Innovate). Students find and register for webinars, CTFs and workshops, other communities get in touch, and admins manage events from a hidden admin area.

Stack: Next.js (App Router), TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Storage), Cloudflare Turnstile, Gemini, Resend. Everything runs on free plans.

## Run it
Requirements: Node.js 22 and a free Supabase project. Accounts for Turnstile, Gemini and Resend are described in [docs/setup.md](docs/setup.md).
```bash
npm install
cp .env.example .env.local   # fill in your values; never commit this file
npm run dev                  # http://localhost:3000
```

## Commands
| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, serve the build |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright) |
| `npm run test:sql` | Checks every migration and the RLS rules in a throwaway local Postgres. Needs Docker, never touches your project |
| `npm run lint`, `npm run typecheck` | ESLint, TypeScript |
| `npm run create-admin` | Creates an admin account (dry run unless `-- --confirm`) |
| `npm run seed` | Sample events (dry run unless `-- --confirm`; `-- --clear --confirm` removes them) |

## Sample data
`npm run seed -- --confirm` inserts four events whose titles start with `[Sample]`. It uses the service-role key, so it writes to whichever Supabase project `.env.local` points at. Remove the samples before launch.

## Keep-alive
Free Supabase projects pause after a week without activity. `vercel.json` runs `/api/cron/keepalive` once a day (allowed on Vercel Hobby). Set `CRON_SECRET` in Vercel; the route refuses requests without it.

## Layout
`src/app` routes, `src/components` UI, `src/server` services, repositories, auth and email, `src/lib` env, schemas and rate limits, `supabase/migrations` SQL, `tests/e2e` browser tests.

## Security
Secrets are read only through `src/lib/env.ts`. Only `NEXT_PUBLIC_` values reach the browser. Row Level Security is on for every table, all writes go through validated API routes, forms need a Turnstile token, and a per-request CSP nonce is set in `src/proxy.ts`.
