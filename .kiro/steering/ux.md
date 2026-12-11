---
inclusion: fileMatch
fileMatchPattern: "**/*.{tsx,css}"
---

# UX rules (4 laws + 10 heuristics)

Why: these rules keep the site easy for first-time students. Check them on every UI change.

## The 4 laws
- Jakob's Law: use familiar patterns. Logo top-left links home, nav at top, magnifier icon
  for search, "Log in" top-right, labelled form fields, primary button at the end of a form.
- Hick's Law: few choices per screen. One primary button per view. Event type filter is
  3 options. Admin form shows only required fields; extras are revealed step by step.
- Fitts's Law: tap targets at least 44x44px with space between them. Primary actions are
  large, full-width on phones, and placed in thumb reach (bottom or end of the form).
- Miller's Law: group content in chunks of about 5-7. Lists are paged (e.g. 6 events per
  page). Long forms are split into labelled sections.

## The 10 heuristics, applied here
1. Status visibility: loading skeletons, disabled "Registering..." button, success banner,
   active nav link highlighted, "x spots left" on events.
2. Real-world words: "Register", "Spots left", "Workshop". No jargon or error codes.
   Dates in a readable form ("Sat 12 Apr, 6:00 PM").
3. User control: Cancel and Back on every form. Keep typed input after an error.
   Confirm before leaving a form with unsaved changes.
4. Consistency: one button style per role, same labels everywhere (always "Register",
   never "Join" or "Sign up"), same card layout for every event.
5. Error prevention: input constraints (email type, max lengths, date picker blocks past
   dates, capacity min 1), smart defaults, disable submit while sending, confirm any delete.
6. Recognition over recall: show the event title and date on the register form. Show field
   hints and examples. Never ask users to remember data from another screen.
7. Efficiency: full keyboard use, autofocus on the first field, Enter submits, browser
   autofill works (correct autocomplete attributes). Beginners see no extra clutter.
8. Minimalist design: one goal per page, no decorative elements that compete with content.
9. Good errors: say what is wrong and how to fix it ("Enter an email like name@mail.com").
   Show errors next to the field and in a summary. Never expose internal details.
10. Help: short hint text under fields, a tooltip for unclear terms (e.g. CTF = Capture The
    Flag), and a small FAQ on the home page. The chatbot (later) is the main help channel.

## Security and UX together
Login errors stay generic ("Email or password is incorrect"). This is a deliberate
exception to heuristic 9 so attackers learn nothing.
