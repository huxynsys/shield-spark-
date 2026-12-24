# Setup and deploy
Every service below has a free plan and needs no card.

## 1. Supabase
1. Create a project at supabase.com.
2. Project settings > API: copy the project URL, the anon key and the service-role key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. The service-role key is secret and server only.
3. SQL editor: run every file in `supabase/migrations`, in number order (`0001` to `0011`), one file per run. `0003_grants.sql` is required because Supabase no longer grants new tables to the API roles. No migration drops a table or column; the only deletes are the scheduled purges of old rate-limit and audit rows.
4. Create the first admin: `ADMIN_EMAIL=you@mail.com ADMIN_PASSWORD='12+ character passphrase' npm run create-admin -- --confirm`. Sign in at `/admin/login` (there is no public link).

## 2. Cloudflare Turnstile
Dashboard > Turnstile > add a widget for your domain and `localhost`. Put the site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret in `TURNSTILE_SECRET_KEY`.

## 3. Gemini
Google AI Studio > create an API key > `GEMINI_API_KEY`. Optional: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`).

## 4. Email (Resend)
resend.com > API Keys > `EMAIL_API_KEY`. `NOTIFY_TO_EMAIL` is the official address that receives form notifications. Without a verified domain, leave `NOTIFY_FROM_EMAIL` empty: Resend's test sender then mails only your own Resend account address. Saved submissions are never lost if an email fails.

## 5. Other values
- `NEXT_PUBLIC_SITE_URL`: your public URL, for example `https://shieldsparkcia.vercel.app`. Canonical links, sitemap and share tags use it.
- `NEXT_PUBLIC_SITE_TIME_ZONE`: IANA name for event times, for example `Asia/Kolkata`.
- `ADMIN_SESSION_DAYS`: admin session length.
- `CRON_SECRET`: random, at least 16 characters.

## 6. Deploy to Vercel
1. Import the GitHub repository in Vercel (Hobby plan).
2. Add every variable from `.env.example` under Settings > Environment Variables. Never put a secret in a `NEXT_PUBLIC_` variable.
3. Deploy. In Turnstile, add the Vercel domain to the widget.
4. Check: `/`, `/events`, `/robots.txt`, `/sitemap.xml`, a form submission, and `/admin/login`.
5. Remove sample events (`npm run seed -- --clear --confirm`).
6. Optional: Google Search Console. The verification file is in `public/`.

## Before release
Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` and `npm audit`.
