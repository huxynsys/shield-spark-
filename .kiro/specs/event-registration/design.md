> SUPERSEDED by `.kiro/specs/shieldspark-site`. Kept for history. Tasks 1-4 are done and carried over; 5-6 are replaced by Supabase tasks A1-A3.

# Design: Event registration demo flow

## Architecture
UI (Next.js pages/components) -> API route handler -> service -> repository -> Firestore.
Public pages read events through server components that call the service.

## Data (Firestore)
- `events/{eventId}`: title, type, startsAt, location, description, capacity,
  registeredCount, createdAt, createdBy.
- `events/{eventId}/registrations/{emailHash}`: name, email, createdAt.
  The document ID is a SHA-256 hash of the lowercased email. A second registration
  with the same email hits the same ID, so duplicates are impossible.
- Registration runs in a Firestore transaction: check capacity, check duplicate,
  write the registration and increment registeredCount together. Why: no overbooking.
- Index: events by startsAt for the paged list.

## Security
- `firestore.rules`: `allow read: if true` for events only, everything else denied,
  all client writes denied. The Admin SDK (server) does every write.
- Admin login: Firebase Auth email/password on the client gives an ID token.
  `POST /api/admin/session` verifies it, checks the `admin` custom claim, and sets an
  httpOnly, secure, sameSite=strict session cookie. Admin pages and routes verify that cookie.
- Admin accounts are created by a one-off script that sets the claim. There is no public sign-up.
- Zod schemas in `src/lib/schemas` validate every body. Errors return a generic message.
- A small rate limiter protects login and register routes.
- Security headers set in next.config (CSP, X-Frame-Options, Referrer-Policy, etc.).

## Routes
- Pages: `/`, `/events`, `/events/[id]`, `/admin/login`, `/admin/events/new`.
- API: `POST /api/admin/session`, `POST /api/admin/events`,
  `POST /api/events/[id]/registrations`.

## Testing
- Vitest: schemas, services (repository mocked), route handlers.
- React Testing Library: forms, event card, empty state.
- Playwright: the full demo flow against localhost.
- Firestore rules are checked by hand in the Firebase console simulator.

## Later specs (not here)
Search and filter by type, .ics calendar link, Gemini chatbot.
