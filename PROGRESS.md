# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C6. Next: C7 (category filter), waiting for "go".
## Works
- C6: full suite, lint, tsc and build pass. Real server: the event page has the form; home and /events do not load Cloudflare's script; the Turnstile secret is accepted (fake token refused with 400).
## In progress
- Nothing.
## Broken or blocked
- NOT verified: the widget drawing in a real browser, and a real registration saved. Headless Chrome showed an empty widget area (no error note). Needs one manual try in a normal browser.
- A manual test writes one real registration to your Supabase project (delete it afterwards in the SQL editor).
