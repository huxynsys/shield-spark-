---
inclusion: always
---

# Product: ShieldSpark

ShieldSpark is a student cybersecurity community (source: SHIELD_SPARK.pdf, idea.md).
Tagline: LEARN | BUILD | SECURE | INNOVATE. It runs webinars, CTFs and workshops.
Values: Learning, Practicality, Collaboration, Innovation, Security, Integrity.
Scope: the COMPLETE site in idea.md, not a demo.

## Problem and users
Students cannot easily find ShieldSpark events, and beginners do not know where to start.
Students browse and register. Admins post events and read messages. Other communities get in touch.

## Pages (main nav: Home, About Us, Our Team, Events, Collaborations, Contact Us)
- Home: hero, who we are, what we do, upcoming events, achievements (hidden until real), social links, contact.
- About: story, vision, mission, values, name and logo meaning, objectives, join us.
- Team: profiles with role, skills, LinkedIn. Collaborations: why, opportunities, inquiry form.
- Events: Upcoming (banner, title, category, description, date, speaker, platform, deadline, Register)
  and Past (empty state: "No past events yet"). CTFs are listed here; the contest runs elsewhere.
- Contact: email, LinkedIn, Instagram, WhatsApp, contact form.

## Every form (contact, collaboration, registration)
Validated on the server, checked by Cloudflare Turnstile, saved first, then an email notification
goes to the official address through a free email service. A failed email never loses the submission.

## Also in scope
Hidden admin area (no public link): create, edit and delete events with banner upload, read
messages, view registrations, export CSV, edit team, social links, contact email and achievements.
Visitors can filter events by category and add an event to their calendar (.ics file, no email service). Gemini chatbot that recommends events and explains the site.

## Out of scope (later)
Dedicated CTF platform, learning resources, blog, member dashboard, student accounts, payments.

## Content rule
Team, social links, public contact email and achievements are edited by admins and stored in
Supabase. Never invent names, links or numbers. Sections with no content hide themselves.

Why: one clear scope keeps the build focused and the site trustworthy.
