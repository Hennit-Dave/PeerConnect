# Design System — PeerConnect

**Scope:** every colour, font, size, space, radius, shadow, icon and piece of interface copy in `src/`.
**Read before:** building or changing any screen, any component in `src/components/ui/`, any Tailwind setup, or any interface text.
**Authority:** This file adds detail to AGENTS.md L-20 to L-23. The tokens in `docs/design/` (`DESIGN.md` is the source; `docs/design/tokens/` holds the generated files) are the source of truth for values. AGENTS.md wins on any conflict. Stop and ask on a conflict (AGENTS.md U-01). Rule IDs here start with `DS-`.

**Two tiers.** **Laws** fail the task if broken, even when the screen looks right. **Style** is fixed in review.

---

## Laws

### Tokens

- **DS-01.** Use token names exactly as they appear in `docs/design/`, with the `peerconnect` namespace. Never rename, abbreviate or invent a token. If a token you need does not exist, stop and ask (AGENTS.md L-20).
- **DS-02.** Components use **semantic** tokens only (the second tier of the two-tier token set, for example a colour role). Never reference a primitive (first-tier) token in a component. Primitives exist only to define the semantic tier.
- **DS-03.** No raw values in components. That includes:
  - arbitrary Tailwind values such as `bg-[#ff6b5e]`, `w-[13px]`, `text-[15px]` or `rounded-[10px]`,
  - inline `style` attributes that set colour, size, spacing, radius or shadow,
  - hex, `rgb()` or `hsl()` values in `.tsx` or `.css` files outside the token wiring in `src/styles/`.
- **DS-04.** Use Tailwind's 4 px spacing scale and nothing else. Never extend the spacing scale for one component.
- **DS-05.** Keep one source for tokens. The Tailwind theme reads the token files. Never keep a second hand-written list of colours. If wiring needs a build tool or a new package, ask first (AGENTS.md L-04).

### Colour and accessibility

- **DS-06.** Coral and red fills always use dark text (`#111827`), never white (AGENTS.md L-21). This holds for buttons, badges, banners, and hover and disabled states.
- **DS-07.** Every text and background pair meets WCAG AA: 4.5:1 for body text, 3:1 for large text and for interface parts such as borders and icons. For any pairing not already approved in `docs/design/`, list the pair and its measured ratio in the task report.
- **DS-08.** Never show a status by colour alone. Every status badge shows a text label as well: request `open`, `claimed`, `expired`, `cancelled`; booking `confirmed`, `completed`, `cancelled`, `no_show`. Show the label in plain words ("No-show"), not the raw enum value.
- **DS-09.** Every interactive element has a visible focus style that uses a token. Never write `outline: none` without a replacement focus style.
- **DS-10.** Every interactive element has these states, all styled from tokens: default, hover, focus, active, disabled, and (for submit buttons and fields) loading and error. Touch targets are at least 44 px (AGENTS.md C-11).
- **DS-11.** Light theme only (AGENTS.md L-22). Do not write `dark:` classes. Set `color-scheme: light` in the root styles and in a `<meta name="color-scheme" content="light">`, so a browser's forced dark mode does not invert the app.

### Typography

- **DS-12.** Use the typeface that `DESIGN.md` names (Manrope, with Inter as the accepted alternative). Load it through `next/font` so the font files are served from this app. Never load fonts from a third-party stylesheet or CDN at runtime. That request would tell a third party who visited (AGENTS.md N-18).

### Copy

- **DS-13.** Never write "verified" about a user, a student, an age or a tutor in interface text (AGENTS.md N-03). Use "confirmed by you", "self-attested", or "not verified by PeerConnect" where the Guidelines page needs the limit stated.
- **DS-14.** An error message says what happened and what the user can do next, in plain words. It never shows a database message, an id or a stack trace (SEC-06).
- **DS-15.** Show a person's time as their own local time plus a label. On the booking confirmation screen show both people's local times, each labeled by name (PRD §7).

### References

- **DS-16.** uxkin and any other reference is for layout and flow only. Tokens win every conflict. Never copy a reference's colour, font, logo, illustration or wording (AGENTS.md L-23).
- **DS-17.** Avatars are initials on a token-coloured circle. The MVP has no profile photos (AGENTS.md Not in the MVP). Do not build an image upload or an image avatar.

---

## Style

- **DS-S01.** Build a shared component once in `src/components/ui/`. A second copy in a feature folder is a bug. Feature components compose shared ones.
- **DS-S02.** Use one icon set, the one `DESIGN.md` names. If it names none, ask. Give every icon-only button an accessible name.
- **DS-S03.** Layout works at 360 px first, then widens. No horizontal scrolling at 360 px.
- **DS-S04.** Keep Tailwind classes in a consistent order. If the project adds a class-sorting Prettier plugin (dev tooling, allowed), let it do the sorting.
- **DS-S05.** Use the same empty-state pattern everywhere: one short sentence about what is missing, and one action when there is one (for example "No slots available in the next 14 days — check back closer to your preferred time", PRD §7).
- **DS-S06.** Respect `prefers-reduced-motion`. Use only the motion tokens.
- **DS-S07.** Sentence case for headings and buttons. Short verbs for buttons: "Claim request", not "Click here to claim this request".
