---
inclusion: always
---

# Product: ShieldSpark

ShieldSpark is a student cybersecurity community (source: SHIELD_SPARK.pdf).
Tagline: LEARN | BUILD | SECURE | INNOVATE. It runs webinars, CTFs and workshops.
Values: Learning, Practicality, Collaboration, Innovation, Security, Integrity.
Use this wording on the site so the tone matches the community.

## Problem
Students cannot easily find ShieldSpark events. Beginners do not know where to start.

## Users
- Students (beginner and intermediate): browse and register for events.
- Admins: log in and post events.

## The ONE demo flow (must work end to end)
1. Admin logs in at /admin/login.
2. Admin creates an event (title, type, date, place, description, capacity).
3. Student opens /events and sees the new event.
4. Student opens the event page.
5. Student registers with name and email.
6. Student sees an on-screen confirmation. Registering twice is refused.

## Must-haves
- The flow above, secure and responsive on phone and laptop.
- Tests for every feature.

## Nice-to-haves (only after the flow is done and tested)
- Event search and filter by type (webinar, CTF, workshop).
- "Add to calendar" (.ics) link after registering.
- AI chatbot (Gemini free tier) that recommends events and explains the site.

## Out of scope for now
Email sending, payments, student accounts, learning paths.

## Success criteria
- The demo flow runs without errors, live, from a clean start.
- No secret in the repo, no open write access to the database.
- Looks like the dark reference style and works on a phone.

Why: a short, fixed flow keeps the build fast and the demo reliable.
