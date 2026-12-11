---
inclusion: always
---

# Security rules

These add to the security rules in tech.md. Do not repeat them elsewhere; update this file.

- Never hard-code API keys, passwords or tokens. Why: code gets committed, shared and leaked.
- Read secrets from environment variables, validated once in `src/lib/env.ts`.
  Why: one place to check, one place to fix.
- Only `NEXT_PUBLIC_` variables may reach the browser, and only the Firebase web config.
  Why: everything in the browser bundle is public.
- Never print secrets in logs, errors or API responses. Why: logs are read by many people and tools.
- Validate all user input on the server with zod before using it. Why: the client can be bypassed.
- Use parameterised queries or the Firestore SDK for any database access. Never build queries
  from raw strings. Why: this prevents injection.
- Never disable authentication, CSRF protection, CSP or CORS "just for testing" without telling me
  first. Why: temporary holes tend to ship.
- If you see a secret in a file or in output, stop and tell me so I can rotate it.
  Why: a leaked key stays valid until it is replaced.
