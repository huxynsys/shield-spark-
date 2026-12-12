> SUPERSEDED by `.kiro/specs/shieldspark-site`. Kept for history. Tasks 1-4 are done and carried over; 5-6 are replaced by Supabase tasks A1-A3.

# Requirements: Event registration demo flow

Scope: only the demo flow in product.md. Chatbot, search/filter and calendar link are separate, later specs.

## R1. Admin login
User story: As an admin, I want to log in so that only I can post events.
- WHEN valid admin credentials are submitted THEN the system SHALL start a secure session and open the admin area.
- WHEN credentials are wrong THEN the system SHALL show a generic error and SHALL NOT say which part was wrong.
- WHEN a non-admin or logged-out user opens an admin page or admin API THEN the system SHALL refuse access.
- WHEN too many login attempts come from one client THEN the system SHALL temporarily block further attempts.

## R2. Create event
User story: As an admin, I want to create an event so that students can find it.
- WHEN an admin submits title, type (webinar, CTF, workshop), date, place, description and capacity THEN the system SHALL validate them on the server and save the event.
- WHEN any field is invalid (empty, too long, past date, capacity under 1) THEN the system SHALL save nothing and show which field is wrong.

## R3. Browse events
User story: As a student, I want to see upcoming events so that I can pick one.
- WHEN a student opens /events THEN the system SHALL list upcoming events, soonest first, in pages.
- WHEN there are no events THEN the system SHALL show a friendly empty state.
- WHEN a student opens an event THEN the system SHALL show its details and remaining spots.

## R4. Register
User story: As a student, I want to register for an event so that I get a spot.
- WHEN a student submits a valid name and email THEN the system SHALL save one registration and show an on-screen confirmation.
- WHEN the same email registers for the same event again THEN the system SHALL refuse and say they are already registered.
- WHEN the event is full or in the past THEN the system SHALL refuse the registration.
- WHEN input is invalid THEN the system SHALL show field errors and save nothing.

## R5. Quality (applies to all)
- The site SHALL work at phone and laptop widths and follow design.md.
- All writes SHALL go through server routes. The database SHALL deny direct client writes.
- No secret SHALL reach the browser or the repository.
- Every requirement SHALL have an automated test.

## R7. Search engine friendliness
User story: As a student, I want to find ShieldSpark events through a search engine.
- Public pages SHALL render full HTML on the server with a unique title and description.
- The site SHALL serve robots.txt and sitemap.xml, with /admin and /api excluded from crawling.
- Each event page SHALL include Event structured data and Open Graph tags.
- Each target keyword ("cybersecurity", "cyber security" and the secondary list in seo.md) SHALL appear at 1.2% to 2.0% density on static pages, and never above 2.0%.
- Rules are in seo.md. Lighthouse SEO SHALL score 95 or more on mobile.

## R6. Usability
User story: As a first-time student, I want an interface I understand immediately.
- The UI SHALL follow the 4 laws and 10 heuristics in ux.md.
- WHEN a request is running THEN the system SHALL show a loading state and block double submits.
- WHEN a form fails validation THEN the system SHALL keep the user's input and show plain-language errors beside the fields.
- Every form SHALL have a Cancel or Back action, and every interactive target SHALL be at least 44px.
