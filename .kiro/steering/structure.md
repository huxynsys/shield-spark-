---
inclusion: always
---

# Structure

```
src/
  app/                 Routes only: pages, layouts, route handlers
    (site)/            public pages: about, team, events, collaborations, contact
    admin/             hidden admin area (login, events, inbox, registrations)
    api/               thin handlers: validate, call a service, return JSON
  components/
    ui/                basic parts (Button, Navbar, Footer, Hero)
    features/          events, forms, chat, admin parts
  server/              server-only code (starts with import "server-only")
    services/          business rules (register, create event, submit message, chat)
    repositories/      the only code that talks to Supabase
    auth/              session cookie and admin checks
    notify/            email notification for every form
  lib/                 env.ts, rate-limit.ts, schemas/ (zod), nav.ts
  types/               shared TypeScript types
supabase/migrations/   SQL: tables, indexes, RLS policies, functions
tests/e2e/             Playwright tests
scripts/               seed data, create admin
```

## Where new code goes
- New page: `src/app/<route>/page.tsx`, thin. Reusable pieces go in `components`.
- New business rule: a service. Never in a component or route.
- New database call: a repository function. Services never import the Supabase client.
- New table or column: a new numbered SQL file in `supabase/migrations`.
- New validation: a zod schema in `src/lib/schemas`, shared by form and API.
- Static copy (About, vision, mission) lives in the page file. People, links and achievements
  come from the database through a content service.

## Naming
- Components: PascalCase files. Everything else: kebab-case.
- Functions camelCase, types PascalCase, constants UPPER_SNAKE_CASE.
- Tests sit next to the code as `name.test.ts(x)`. E2E tests go in tests/e2e.

Why: clear layers make the code easy to read, test, secure and scale.
