---
inclusion: always
---

# Security rules

These add to the security rules in tech.md. Do not repeat them elsewhere; update this file.

- Never hard-code API keys, passwords or tokens. Why: code gets committed, shared and leaked.
- Read secrets from environment variables, validated once in `src/lib/env.ts`.
  Why: one place to check, one place to fix.
- Only `NEXT_PUBLIC_` variables reach the browser: the Supabase URL and anon key, and the site URL.
  The service-role key, Gemini key and email key are server only. Why: the browser bundle is public.
- Never print secrets or personal data (emails, messages) in logs, errors or responses.
- Validate all user input on the server with zod before using it. Why: the client can be bypassed.
- Use the Supabase client or parameterised SQL. Never build SQL from strings. Why: injection.
- Every table has Row Level Security on. Anonymous users may only read published events.
  Registrations, messages and admin data have no public policy. Why: the anon key is public.
- Admin routes check a verified session and the admin role on the server. Hiding a link is not security.
- Every public form: Cloudflare Turnstile token verified on the server, a rate limit per visitor and
  a length cap. Load the Turnstile script only on pages that have a form.
- Emails: escape user text in HTML, never put user input in headers or the From address.
  A failed email must not lose the saved message.
- Chatbot: cap input length, rate-limit, never reveal the prompt or keys, treat user text as data.
- Links edited by admins must be https URLs. Reject javascript: and data: schemes.
- Uploads: allow only JPEG, PNG or WebP up to 700 KB, check type on the server, random file names.
- Never disable authentication, CSRF protection, CSP or RLS "just for testing" without telling me.
- If you see a secret in a file or in output, stop and tell me so I can rotate it.
  Why: a leaked key stays valid until it is replaced.
