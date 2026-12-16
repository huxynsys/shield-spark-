# UI reference (extracted from the archived design skills)

Read this only when building admin screens (E), the chatbot widget (F3), images and copy. It is not loaded
automatically. Where it disagrees with `.kiro/steering/design.md`, `ux.md` or `seo.md`, those win.

## 1. Interactive states
- States: default, hover, focus-visible, active, disabled, loading, error. When several apply: disabled > loading > active > focus > hover > default.
- Transitions: colour, background, border 150ms ease-in-out. Transform and shadow 200ms ease-out. Reduced motion is already honoured in `globals.css`.
- Focus: 2px ring with 2px offset (global in `globals.css`). Use `focus-visible`, never remove the outline without a replacement.
- Disabled: use the native `disabled` attribute, 50% opacity, `cursor-not-allowed`. Keep contrast at 3:1 or better.
- Loading: disable the control, change the label ("Saving…"), set `aria-busy="true"` on the form. Spinner: inside the button, trailing in an input, centred on a card or page.
- Error: danger border, message below the field in danger text, `aria-invalid`, `aria-describedby`, plain words, an icon or text as well as colour. Danger text needs the page background behind it (on the slate surface it is only 3.9:1).

## 2. Component specs for the admin area
- Targets: every control at least 44px tall (project rule), even where the generic spec says 32 or 40.
- Input: label above, hint and error below, 16px text (smaller makes iOS zoom the page), 12px padding.
- Card: rounded-2xl, 24px padding, 16px gap between header, content and footer.
- Badge: pill, 12px text, 4px by 10px padding. Use for read/unread, open/full, published.
- Alert: icon, title, description, optional dismiss. Errors use `role="alert"`, success uses `role="status"`.
- Confirm dialog (delete in E5): use the native `<dialog>` with `showModal()` (it traps focus and closes on Esc), return focus to the trigger, name what will be deleted, order Cancel then Confirm, do not focus the destructive button first. Widths: 384px simple, 512px default, 640px forms.
- Table (registrations, inbox): `<caption>`, `<th scope="col">`, text left, numbers right, actions right. Cell padding 12px by 16px, rows 48px (40 compact). Row hover and selected states. On a phone scroll inside an `overflow-x-auto` wrapper or stack as cards.

## 3. Accessibility patterns
- Forms: every input has a label (`htmlFor`), hints and errors linked with `aria-describedby`, required fields marked in text, related fields in `fieldset` and `legend`, error summary gets focus.
- Keyboard: Tab order matches the visual order. Esc closes dialogs and menus. Arrow keys move inside menus and tabs. The skip link already exists.
- Screen readers: icon-only buttons need `aria-label`, decorative icons `aria-hidden`, new windows say "(opens in a new tab)" (`Button` does this). Chat messages (F3) go in a `aria-live="polite"` region.
- Contrast: text 4.5:1, large text and UI parts 3:1. Never use colour alone for meaning.
- Check before release: keyboard-only pass, 200% zoom, 375px width, Lighthouse accessibility. An automated checker such as axe is not installed; ask before adding one.

## 4. Voice and microcopy
- Voice is constant, tone adapts. Tone by context: marketing engaging and benefit-focused, errors calm and say how to fix it, success brief, help pages instructional.
- Proposed voice (confirm with the owner): clear, practical, encouraging, responsible. These follow the values in the brand PDF (Learning, Practicality, Collaboration, Innovation, Security, Integrity).
- Words to avoid because they are vague or overused: revolutionary, best-in-class, seamless, synergy, leverage (say "use").
- Test copy by asking: does it sound like us, would a competitor say it, does the audience care, is it consistent with the values?
- Chatbot (F2): same voice, short answers, say so when it does not know, never invent events or dates.

## 5. Images and logo
- Event banner: 16:9, recommended 1280 by 720 (minimum 640 by 360), JPEG, PNG or WebP, 500 KB limit. Keep the important part in the centre 70 to 80%. The title is HTML text, so avoid text in the image (under 20% of it).
- Share image (G2 Open Graph): 1200 by 630 works for Facebook and LinkedIn (1200 by 627) and is close to X (1200 by 675). Keep text and logo inside the centre 80%.
- Other sizes if an admin makes posts: Instagram post 1080 by 1080, story 1080 by 1920, website hero 1920 by 600-1080, blog header 1200 by 628.
- Team photo: square, at least 320 by 320, shown as a 128px circle.
- Icons: SVG, `viewBox="0 0 24 24"`, `currentColor`, one stroke width, a `<title>` or `aria-hidden`, no emoji. Draw at 24px and check at 16px and 48px.
- Logo: full logo at least 120px wide on screen, icon-only at least 24px (favicon 32 by 32, Apple touch 180 by 180). Clear space equals the height of the shield. Do not stretch, recolour, add shadows or put on busy backgrounds. The lettering is black, so use a light panel behind the full logo (About page does).

## 6. Typography and Tailwind v4 notes
- Body 16px or more, line height 1.5 to 1.6 (headings 1.1 to 1.3), lines 65 to 75 characters (`max-w-prose`). No long all-caps text, no justified text, no thin weights at small sizes.
- Tokens live in `@theme` in `globals.css`. Use token names (`bg-surface`, `text-muted`), never hex. Add tokens there, and add new custom utilities with `@utility` only when a pattern repeats.
- Mobile first. Breakpoints: sm 640, md 768, lg 1024, xl 1280. Use `max-md:` for phone-only rules and container queries (`@container`, `@md:`) for components that live in different widths.
- Test at 320, 375, 768, 1024 and 1280px.

## 7. Archived skills
Moved to `.kiro/archive/skills/`: banner-design, brand, design (logo, CIP, icons, social photos, need a Gemini key and Python), design-system, slides, ui-styling (shadcn is not allowed by `tech.md`). Restore one with `git mv .kiro/archive/skills/<name> .kiro/skills/<name>`.
