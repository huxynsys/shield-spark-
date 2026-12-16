# Tasks: ShieldSpark complete site

Each task takes 10-15 minutes, leaves the app running and ends with tests, lint and types passing.
Already done from the demo spec: scaffold, theme, navbar, footer, button, hero, event and registration schemas.

## A. Supabase foundation
- [x] A1. Add `@supabase/supabase-js` (ask first). Migration 0001 (events, registrations, messages, RLS, indexes), env check, server client. Remove Firebase code, rules, env and packages. (R7)
- [x] A2. Update event schemas and types: category, speaker, platform, banner URL, registration deadline. (R2)
- [x] A3. Event repository and service: upcoming, past, by id, paging. (R2)
- [x] A4. Seed script, `GET /api/cron/keepalive` guarded by CRON_SECRET, `vercel.json` daily cron. (R7)

## B. Content and static pages
- [x] B1. Migration 0002 (team, achievements, settings with RLS), content repository, service and https-only URL schemas. (R1, R5)
- [x] B2. Navbar with the six links and no admin link, footer with social links from settings (hidden when empty). (R1)
- [x] B3. Home sections: who we are, what we do, upcoming events, achievements, join community, contact. (R1)
- [x] B4. About page from the PDF: story, vision, mission, values, name and logo meaning, objectives. (R1)
- [x] B5. Team page with "coming soon" when empty. (R1)
- [x] B6. Collaborations page content (form arrives in D3). (R1)

## C. Events and registration
- [x] C1. `/events` with Upcoming, Past and empty states. (R2)
- [x] C2. `/events/[id]` with banner, details, spots left, 404 handling. (R2)
- [x] C3. Migration 0003 `register_for_event` function and registration service. Test every rule. (R3)
- [x] C4. Rate limiter and Turnstile verification service, tested with mocked fetch. (R3, R4)
- [x] C5. `POST /api/events/[id]/registrations`: valid, invalid, duplicate, full, closed, spam, rate-limited. (R3)
- [x] C6. Turnstile widget (loads only on form pages) and the registration form with confirmation. (R3)

- [x] C7. Category filter on `/events`: `?category=` (validated against the three categories), links above both lists, passed through the service and repository, shareable and noindex when filtered. (R2)
- [ ] C8. "Add to calendar": `GET /api/events/[id]/calendar` builds an escaped .ics (CRLF lines, UID, DTSTAMP, UTC times) and the event page links to it. (R3)

## D. Forms and email
- [ ] D1. Message schema, repository, service, `POST /api/contact` and `/api/collaborations`. (R4)
- [ ] D2. Contact page with form and official channels. (R4)
- [ ] D3. Collaboration inquiry form. (R4)
- [ ] D4. Choose the free email service (ask first), `notify()` wired into all three forms, failure never loses data. (R3, R4)

## E. Admin (hidden)
- [ ] E1. Admin creation script, `POST /api/admin/session`, server guard, rate limit. (R5)
- [ ] E2. `/admin/login` and admin layout (noindex, no public link). (R5)
- [ ] E3. Image upload service (type, size, random name) and `POST /api/admin/events`. (R5)
- [ ] E4. Admin event list and create form. (R5)
- [ ] E5. Edit and delete events with confirmation. (R5)
- [ ] E6. Inbox: read and unread messages. (R5)
- [ ] E7. Registrations view and CSV export. (R5)
- [ ] E8. Team members: add, edit, delete, photo, order, publish. (R5)
- [ ] E9. Social links, public contact email and achievements editor. (R5)

## F. Chatbot
- [ ] F1. Knowledge builder from events and site content, with tests. (R6)
- [ ] F2. `POST /api/chat` with Gemini, input cap, rate limit, prompt-injection tests. (R6)
- [ ] F3. Chat widget: accessible, mobile friendly, clear errors. (R6)

## G. Finish
- [ ] G1. Security headers and CSP (Supabase, Turnstile, Gemini), `npm audit`, secret scan of the build. (R7)
- [ ] G2. SEO per seo.md: metadata, robots, sitemap, JSON-LD, Open Graph, site-wide keyword density test (report shortfalls, never pad), Lighthouse. (R7)
- [ ] G3. Playwright: visitor flows, admin flow, forms, chatbot. (R1-R6)
- [ ] G4. Responsive and accessibility pass at 375px and 1280px, ux.md check, reviewer agent. (R7)
- [ ] G5. README, setup guide for Supabase, Turnstile, Gemini and email, deploy to Vercel (ask first). (R7)

## Cut list (later)
Dedicated CTF platform, learning resources, blog, member dashboard, student accounts, payments.
