---
inclusion: fileMatch
fileMatchPattern: "**/*.{tsx,css}"
---

# Design

Style: dark, bold and techy, like the reference (black hero, floating pill
navbar, solid headline with one orange accent word, gradient pill buttons). Dark mode only.
Colours come from the logo (orange lightning on a dark slate shield).

## Colours (define once as Tailwind theme tokens, never hard-code hex in components)
- background `#0B0B0F`, surface/cards `#2F3A4C` fading to `#231615`
- primary orange `#F05207` (one shade, no light variant; 5.5:1 on the page background, 3.2:1 on cards so keep small card text white)
- text `#FFFFFF`, muted text `#A7ADB8`, border white at 10% opacity
- gradient for buttons only: light orange -> orange. Headlines are solid (white, one orange accent word)
- error `#FF5C5C`, success `#4ADE80`

## Fonts
- Headings: Orbitron (wide, like the logo lettering). Body: Inter.
- Load with next/font so no external request slows the page.

## Layout and spacing
- Mobile first, then scale up. Breakpoints: sm 640, md 768, lg 1024.
- Spacing scale of 4px steps (Tailwind defaults). Page padding 16px on phone, 24px+ on desktop.
- Max content width 1152px, centred.

## Components
- Navbar: floating pill, slate at 80% opacity, rounded-full, collapses to a menu on phones.
- Buttons: rounded-full. Primary = gradient fill. Secondary = outlined.
- Cards: rounded-2xl, slate surface, subtle border, orange glow on hover.
- Forms: visible labels, inline error text, large tap targets (min 44px).

## Accessibility basics
- Text contrast at least 4.5:1 on its background.
- Visible focus ring (orange) on every interactive element.
- Semantic HTML (nav, main, button, label). Alt text on images.
- Respect prefers-reduced-motion. Never rely on colour alone.

Also follow ux.md (4 UX laws and 10 usability heuristics) and seo.md.
More component specs, accessibility patterns, image sizes and voice: docs/ui-reference.md (read on demand).

Why: one set of tokens keeps the site consistent and easy to restyle.
