# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8, D1 (19 of 39). Next: D2 (Contact page and form), waiting for "go".
## Works
- D1: 743 tests, lint, tsc, build pass. Live: a test row was inserted into your `messages` table, read back (read_at null), deleted (0 left); the anon key is refused (42501).
- Live requests to both endpoints: 403 other site, 415 wrong type, 400 bad fields, 400 form error for unknown fields, 400 captcha_failed for a fake token, 405 GET. Invalid requests did not use rate-limit hits; valid-looking ones did (counter checked).
- Registration route moved onto the shared pipeline; its 17 tests passed unchanged. No personal data in server logs.
## In progress
- Nothing.
## Broken or blocked
- No message has been saved through the real endpoint yet: that needs a real Turnstile token (forms arrive in D2 and D3). The email notification is D4 (needs your choice of service).
- C6 manual registration test still open.
