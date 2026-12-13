# ShieldSpark

ShieldSpark is the website of a student cybersecurity community (Learn | Build | Secure | Innovate). Students find and register for webinars, CTFs and workshops, other communities get in touch, and admins manage events through a hidden admin area.

## Run it

Requirements: Node.js LTS and a free Supabase project.

```bash
npm install
cp .env.example .env.local   # fill in your values; never commit this file
npm run dev                  # http://localhost:3000
```

Database: in the Supabase SQL editor run `supabase/migrations/0001_init.sql`, `0002_site_content.sql`, `0003_grants.sql`, `0004_register_function.sql` and `0005_rate_limits.sql`, in that order. Supabase no longer grants new tables to the API roles automatically, so 0003 is required. `npm run test:sql` checks all migrations and the registration rules in a throwaway local Postgres (needs Docker; it never touches your project).

Other commands: `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build`.

## Sample data

`npm run seed` is a dry run that prints what it would add. `npm run seed -- --confirm` inserts four events whose titles start with `[Sample]`. `npm run seed -- --clear --confirm` deletes only those. It needs `.env.local` and the service-role key, so it writes to whichever Supabase project that file points at. Remove the samples before launch.

## Keep-alive

Free Supabase projects pause after a week without activity. `vercel.json` runs `/api/cron/keepalive` once a day (allowed on Vercel's free Hobby plan). Set `CRON_SECRET` (at least 16 random characters) in Vercel; Vercel sends it as a Bearer token and the route refuses anything else.

## Demo script

_To be filled in later._
