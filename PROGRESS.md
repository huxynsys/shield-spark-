# Progress
Spec: `shieldspark-site`. Done: A1-A4, B1-B6, C1-C8 (18 of 39). Group C finished. Next: D1 (messages API), waiting for "go".
## Works
- C8: 675 tests, lint, tsc, build pass. Real server, your sample event: 200 text/calendar, safe attachment name, CRLF lines, 404 for unknown or malformed ids.
- The real file parsed cleanly with ical.js (independent parser): title, UTC start, 1h duration, line breaks, URL.
- Hostile event text cannot add properties (tests); lines folded at 75 bytes without splitting characters.
## In progress
- Nothing.
## Broken or blocked
- Events have no end time, so calendars show a 1-hour block. Adding an end time needs a database column and a form field (E3/E4); say if you want it.
- Not opened in a real calendar app (Google, Apple, Outlook). C6 manual registration test still open.
