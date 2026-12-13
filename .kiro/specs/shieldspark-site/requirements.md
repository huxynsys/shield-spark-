# Requirements: ShieldSpark complete site

Replaces the demo spec `event-registration` (tasks 1-4 and the layout work stay valid).
Rules for look, UX, SEO and security are in `.kiro/steering`.

## R1. Pages and navigation
- WHEN a visitor opens the site THEN the navbar SHALL show Home, About Us, Our Team, Events, Collaborations and Contact Us, and SHALL NOT link to the admin area.
- Home, About, Team, Collaborations and Contact SHALL contain the sections listed in product.md.
- WHEN a section has no real content (achievements, team, social links) THEN the page SHALL hide it or show a neutral "coming soon" line, never invented data.

## R2. Events
- WHEN a visitor opens /events THEN the system SHALL list upcoming events soonest first, in pages, and a Past Events section with the empty state "No past events yet".
- WHEN a visitor picks a category (webinar, CTF, workshop) THEN both event lists SHALL show only that category, and the choice SHALL be a shareable link.
- Each event SHALL show banner, title, category, description, date and time, speaker (if any), platform, registration deadline and spots left.

## R3. Registration
- WHEN a student submits a valid name and email before the deadline THEN the system SHALL save one registration, show an on-screen confirmation and send a notification email.
- The system SHALL refuse a duplicate email, a full event, a closed deadline or a past event, saving nothing.
- WHEN a visitor chooses Add to calendar on an event page THEN the system SHALL download a valid .ics file with the event's title, time, platform and link, with all text escaped.
- Capacity and duplicate checks SHALL run in one database transaction so two students cannot take the last spot.

## R4. Contact and collaboration forms
- WHEN a visitor submits a valid message THEN the system SHALL save it, show a confirmation and send a notification email.
- The system SHALL reject spam: a missing or failed Turnstile check, or an exceeded rate limit. This applies to the contact, collaboration and registration forms.
- WHEN the email service fails THEN the message SHALL stay saved and the visitor SHALL still see success.

## R5. Admin (hidden)
- WHEN valid admin credentials are submitted THEN the system SHALL start a secure session. Wrong credentials SHALL give one generic error.
- WHEN a non-admin opens any admin page or API THEN the system SHALL refuse access.
- An admin SHALL create, edit and delete events (delete needs confirmation), upload a banner (JPEG, PNG or WebP up to 500 KB), read messages, view registrations and export them as CSV.
- An admin SHALL also edit team members (with photo), social links, the public contact email and achievements. WHEN saved THEN the public pages SHALL show the change.

## R6. Chatbot
- WHEN a visitor asks about events or the site THEN the chatbot SHALL answer only from event data and site content, and say so when it does not know.
- The chat API SHALL cap input length, rate-limit visitors and never reveal keys or instructions.

## R7. Quality
- Every page SHALL work at 375px and 1280px, follow design.md and ux.md, and pass the SEO rules in seo.md (including keyword density 1.2% to 2.0%).
- The Turnstile script SHALL load only on pages that have a form.
- Admin pages SHALL be noindex and absent from the sitemap and robots.txt allow list.
- The free Supabase project SHALL NOT pause: a daily cron SHALL read the database.
- Every requirement SHALL have an automated test. No secret SHALL reach the browser or the repository.
