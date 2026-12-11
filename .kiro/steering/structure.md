---
inclusion: always
---

# Structure

```
src/
  app/                 Next.js routes only (pages, layouts, route handlers)
    events/            public list and [id] detail
    admin/             login and event creation (server-protected)
    api/               route handlers: thin, validate then call a service
  components/          reusable UI (ui/ = basic parts, features/ = event parts)
  server/              server-only code
    services/          business rules (register, create event)
    repositories/      the only code that talks to Firestore
    auth/              session cookie and admin checks
  lib/                 shared helpers: env.ts, rate-limit.ts, zod schemas
  types/               shared TypeScript types
tests/e2e/             Playwright tests
firestore.rules        database rules (deny client writes)
scripts/               seed data script
```

## Where new code goes
- New page: `src/app/<route>/page.tsx`. Keep it thin, call components and services.
- New business rule: a service in `src/server/services`. Never in a component or route.
- New database call: a repository function. Services never import firebase-admin.
- New validation: a zod schema in `src/lib/schemas`, shared by form and API.
- New component: `src/components`. One component per file.

## Naming
- Components: PascalCase files (EventCard.tsx). Everything else: kebab-case.
- Functions camelCase, types PascalCase, constants UPPER_SNAKE_CASE.
- Tests sit next to the code as `name.test.ts(x)`. E2E tests go in tests/e2e.
- Files that must stay on the server start with `import "server-only"`.

Why: clear layers make the code easy to read, test, secure and scale.
