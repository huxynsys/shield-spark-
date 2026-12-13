# Design: ShieldSpark complete site

## Architecture
UI -> API route -> service -> repository -> Supabase. Public pages are server components with ISR.
Email and Gemini are called with plain fetch from server code only.

## Data (supabase/migrations, Row Level Security on every table)
- `events`: id, title, category (webinar|ctf|workshop), description, starts_at, platform, speaker,
  banner_url, registration_deadline, capacity, registered_count, created_at, created_by.
  Policy: public SELECT. No public write.
- `registrations`: id, event_id, name, email (lowercased), created_at. UNIQUE (event_id, email).
  No public policy.
- `messages`: id, kind (contact|collaboration), name, email, organisation, body, created_at, read_at.
  No public policy.
- SQL function `register_for_event(event_id, name, email)`: locks the event row, checks deadline,
  start time, capacity and duplicate, inserts, increments the count. One transaction.
- `team_members`: id, name, role, skills, linkedin_url, photo_url, sort_order, published.
  `achievements`: id, label, value, sort_order. `site_settings`: key, value (public contact email,
  LinkedIn, Instagram, WhatsApp URLs). Public SELECT only (team: published rows), no public write.
- Storage bucket `site-images` (banners, team photos): public read, writes only through the server.
- Indexes: events(starts_at), registrations(event_id), messages(created_at).

## Security
- Browser holds only the anon key, which RLS limits to reading events. The service-role key is server only.
- Admin login: server route calls Supabase Auth with email and password, checks `app_metadata.role = admin`,
  stores the access token in an httpOnly, secure, sameSite=strict cookie, and verifies it on every admin request.
- Admin accounts are created by a script. No public sign-up.
- Forms: zod validation, Turnstile token checked by a server call to Cloudflare siteverify, per-visitor
  rate limit, length caps. Admin-edited links are validated as https URLs.
- Notifications: `notify(kind, data)` builds a plain-text and escaped-HTML email and posts to the email
  API. It runs after the save and never throws to the caller.
- Chat: system prompt plus a compact knowledge block (upcoming events, site content). Input capped at 500
  characters, 10 requests per minute per visitor, user text passed as data only.

## Routes
- Pages: `/`, `/about`, `/team`, `/events`, `/events/[id]`, `/collaborations`, `/contact`,
  `/admin/login`, `/admin`, `/admin/events/new`, `/admin/events/[id]`, `/admin/inbox`, `/admin/registrations`, `/admin/team`, `/admin/settings`.
- API: `POST /api/events/[id]/registrations`, `GET /api/events/[id]/calendar` (.ics), `POST /api/contact`, `POST /api/collaborations`,
  `POST /api/chat`, `POST /api/admin/session`, `/api/admin/events`, `/api/admin/team`, `/api/admin/settings`, `GET /api/cron/keepalive`.

## Testing
Vitest for schemas, services (repositories mocked) and route handlers. Testing Library for components.
Playwright for visitor and admin flows. SQL policies and the register function are checked against a
local or test Supabase project by the user and listed in the README.
