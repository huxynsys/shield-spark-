> SUPERSEDED by `.kiro/specs/shieldspark-site`. Kept for history. Tasks 1-4 are done and carried over; 5-6 are replaced by Supabase tasks A1-A3.

# Tasks: Event registration demo flow

Each task takes 10-15 minutes and leaves the app running with tests passing.
There is no fixed deadline. The last task reserves 30 minutes for polish and demo prep.

- [x] 1. Scaffold Next.js + TypeScript + Tailwind, Vitest, ESLint. Add theme tokens, fonts (Orbitron, Inter) and a home page placeholder. (R5)
- [x] 2. Build the responsive layout: floating pill navbar with mobile menu, footer, gradient button component. Add component tests. (R5)
- [x] 3. Build the home hero (gradient headline, tagline from the PDF, "Browse events" button). (R3)
- [x] 4. Add event types and zod schemas (event, registration) with tests. (R2, R4)
- [x] 5. Add Firebase setup: `lib/env.ts` validation, client and admin init (server-only), `.env.example`, `firestore.rules` (deny client writes). (R5)
- [x] 6. Add the event repository and service (list with paging, get by id), tests with a mocked repository. (R3)
- [ ] 7. Add a seed script and build `/events` with the event card, paging and empty state. Test the components. (R3)
- [ ] 8. Build `/events/[id]` with details and remaining spots, plus not-found handling. Test it. (R3)
- [ ] 9. Add the registration service: transaction, duplicate check, capacity and past-date checks. Test every rule. (R4)
- [ ] 10. Add the rate limiter and `POST /api/events/[id]/registrations`. Test valid, invalid, duplicate, full and rate-limited cases. (R4, R5)
- [ ] 11. Build the registration form with field errors and on-screen confirmation. Test it. (R4)
- [ ] 12. Add the admin account script and `POST /api/admin/session` (verify token, admin claim, secure cookie, rate limit). Test it. (R1)
- [ ] 13. Build `/admin/login` and the server-side admin guard for admin pages and routes. Test allowed and refused access. (R1)
- [ ] 14. Add `POST /api/admin/events` (admin only, validated) and the create-event service. Test it. (R2)
- [ ] 15. Build the `/admin/events/new` form with field errors and a redirect to the new event. Test it. (R2)
- [ ] 16. Add security headers (CSP etc.), run `npm audit`, and confirm no secret is exposed to the browser. (R5)
- [ ] 17. Add SEO per seo.md: page metadata, robots.ts, sitemap.ts, Event JSON-LD, Open Graph image, canonical URLs, and a keyword density test (1.2%-2.0% per keyword). Test the generated output and run Lighthouse. (R7)
- [ ] 18. Write the Playwright test for the full demo flow (login, create, browse, register, duplicate refused). (R1-R4)
- [ ] 19. Responsive and accessibility pass at 375px and 1280px: contrast, focus rings, tap targets. Check every screen against ux.md (4 laws, 10 heuristics). Run the reviewer agent and fix blockers. (R5, R6)
- [ ] 20. Polish and demo prep (30 min): clean seed data, fill the README "Demo script", rehearse the flow, deploy to Vercel (ask first). (R5)

## Cut list (not in this spec)
Search and filter, .ics calendar link, Gemini chatbot, email, learning paths, student accounts.
