# DESIGN.md — PeerConnect

Design system reference for agents building or modifying this codebase. Structured after Material Design 3 color roles ([m3.material.io/styles/color/roles](https://m3.material.io/styles/color/roles)); source colors are the project's own brand hexes, organized into M3 roles rather than regenerated from them — every hex below is literal, not a suggestion to re-derive.

Namespace: `peerconnect` · Everything needed to implement the system — rationale, CSS variables, Tailwind config, and raw W3C tokens — lives in this one file.

## Rules for implementation

- Coral (`tertiary`) is the CTA/action color. Indigo (`primary`) is brand/trust — used for links, focus states, and nav, **not** for buttons.
- Never pair white text with `tertiary` or `error` fills — both fail WCAG AA (2.26:1 and 3.76:1 respectively). Use `on-tertiary` / `on-error` (`#111827`) instead.
- Buttons and status-pill labels use `font-semibold` (600), never `font-normal`.
- Default corner radius is `rounded-xl` (cards); don't introduce sharp corners or radii outside the `shape` scale below.
- If a decision here seems ambiguous, check the rationale in this file before improvising a new value.

---

## 1. Color — M3 role mapping (light theme)

**Key decision:** Indigo is the brand/trust color but Coral is the action color — so Coral maps to M3's **Tertiary**, not Primary. In standard M3, Primary usually *is* the CTA color; PeerConnect deliberately splits "credibility" from "action," so Tertiary carries that duty instead.

### Primary — Indigo
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `primary` | `#4F46E5` | — | Brand marks, links, focus rings, active nav state |
| `on-primary` | `#FFFFFF` | 6.29:1 ✅ | Text/icons on filled primary |
| `primary-container` | `#E3E2F3` | — | Selected chip/tab backgrounds |
| `on-primary-container` | `#131047` | 13.78:1 ✅ | Text on primary-container |
| `inverse-primary` | `#AAA6F2` | 6.65:1 on inverse-surface | Primary accents on dark toasts/snackbars |

### Secondary — Muted Indigo *(proposed — not in original brief, confirm or replace)*
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `secondary` | `#565383` | — | Low-emphasis buttons, unselected chips |
| `on-secondary` | `#FFFFFF` | 7.09:1 ✅ | Text/icons on filled secondary |
| `secondary-container` | `#E8E8ED` | — | Subtle selected states |
| `on-secondary-container` | `#262537` | 12.26:1 ✅ | Text on secondary-container |

M3 requires a secondary role and the brief didn't specify one, so this is a desaturated version of the primary hue (same hue, ~30% of the chroma — the same logic Material's own algorithm uses). Swap it for a real brand color if one exists.

### Tertiary — Coral (CTA / accent)
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `tertiary` | `#FB923C` | — | "Book Session," "Post Request," all primary CTAs |
| `on-tertiary` | `#111827` | 7.84:1 ✅ | Text/icons on filled tertiary |
| `tertiary-container` | `#F5EAE0` | — | Soft CTA-adjacent backgrounds, highlight cards |
| `on-tertiary-container` | `#4F2808` | 10.81:1 ✅ | Text on tertiary-container |

⚠️ White text on `#FB923C` is only **2.26:1** — well under WCAG AA. Use `on-tertiary` (near-black), not white.

### Error
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `error` | `#EF4444` | — | Cancellations, report/block actions |
| `on-error` | `#111827` | 4.71:1 ✅ (tight) | Text/icons on filled error |
| `error-container` | `#F4E1E1` | — | Destructive-action confirmation banners |
| `on-error-container` | `#4A0C0C` | 12.38:1 ✅ | Text on error-container |

⚠️ White text on `#EF4444` is **3.76:1** — fails AA for normal text. Dark text (`on-error`) passes at 4.71:1 but with little margin — fine for buttons/badges, but prefer `on-error-container` (12.38:1) for anything smaller than 14px bold.

### Success *(custom M3 extension — same 4-token pattern as FAA's status tokens)*
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `success` | `#22C55E` | — | Confirmed bookings, completed sessions |
| `on-success` | `#111827` | 7.79:1 ✅ | Text/icons on filled success |
| `success-container` | `#E3F3E9` | — | Confirmation banners, success toasts |
| `on-success-container` | `#114524` | 9.61:1 ✅ | Text on success-container |

### Warning *(custom M3 extension)*
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `warning` | `#F59E0B` | — | Pending requests, unconfirmed slots |
| `on-warning` | `#111827` | 8.26:1 ✅ | Text/icons on filled warning |
| `warning-container` | `#F5EDE0` | — | Pending-state banners |
| `on-warning-container` | `#4D3409` | 9.98:1 ✅ | Text on warning-container |

Material core only ships an Error status role — Success and Warning aren't official M3 roles. They're added here in the same container/on-container four-token pattern so they behave consistently with the roles that are.

### Neutral / Surface
| Role | Hex | Contrast | Usage |
|---|---|---|---|
| `surface` / `background` | `#F9FAFB` | — | Page background |
| `on-surface` / `on-background` | `#111827` | 16.98:1 ✅ | Body text |
| `on-surface-variant` | `#6B7280` | 4.63:1 ✅ (tight) | Secondary text, timestamps |
| `surface-dim` | `#E0E4EB` | — | Recessed sections |
| `surface-bright` | `#F9FAFB` | — | Same as surface (already near-white) |
| `surface-container-lowest` | `#FFFFFF` | — | Pure white insets (input fields) |
| `surface-container-low` | `#F6F7F9` | — | Subtle card backgrounds |
| `surface-container` | `#F2F3F5` | — | Default card fill on surface |
| `surface-container-high` | `#EAECF0` | — | Nested cards, hover states |
| `surface-container-highest` | `#E4E7EC` | — | Most-elevated flat surface |
| `outline` | `#7182A7` | 3.69:1 (non-text) | Input borders, dividers |
| `outline-variant` | `#D1D6E0` | — | Subtle/disabled borders |
| `inverse-surface` | `#212836` | — | Dark toast/snackbar background |
| `inverse-on-surface` | `#F9FAFB` | 14.14:1 ✅ | Text on inverse-surface |
| `scrim` / `shadow` | `#000000` | — | Modal overlays, elevation shadows |
| `surface-tint` | `#4F46E5` (= primary) | — | Elevation tint overlay reference |

`on-surface-variant` sits at 4.63:1 — clears AA (4.5:1) but with almost no margin. Fine for 14px+ timestamps; avoid for anything smaller.

---

## 2. Typography

Single font family (not the expressive/utilitarian split used on the portfolio and FAA projects) — fits a "study app, not corporate SaaS" direction better than a display/body pairing.

**Font:** Manrope — rounder terminals, slightly geometric, fits "approachable, energetic" better than Inter's more neutral feel. Inter is a fully valid swap (more real-world Tailwind precedent, marginally wider weight range); both are free and `next/font`-optimized, so swapping is a one-line change, not a token change.

M3's native type scale has 15 roles across 5 groups (display/headline/title/body/label), each normally at its own size. PeerConnect condenses that onto 7 approved sizes and 3 weights (400/600/700) — several roles intentionally share a pixel value, differentiated by weight and usage instead of size.

| M3 role | Size / Line-height | Weight | Usage |
|---|---|---|---|
| Display Large | 40 / 48 | 700 | Hero headline (h1) |
| Display Medium | 32 / 40 | 700 | Hero sub-statement, heavier variant of h2 |
| Display Small | 32 / 40 | 600 | Page titles (h2) |
| Headline Large | 24 / 32 | 700 | Section headers needing extra weight |
| Headline Medium | 24 / 32 | 600 | Section headers (h3) |
| Headline Small | 20 / 28 | 600 | Sub-section headers |
| Title Large | 20 / 28 | 600 | Card group titles (h4) |
| Title Medium | 16 / 24 | 600 | Tutor/request card titles |
| Title Small | 14 / 20 | 600 | Compact list-item titles |
| Body Large | 16 / 24 | 400 | Primary reading text |
| Body Medium | 14 / 20 | 400 | Secondary reading text |
| Body Small | 12 / 16 | 400 | Timestamps, muted meta text |
| Label Large | 14 / 20 | 600 | Button labels |
| Label Medium | 12 / 16 | 600 | Status pills ("Pending," "Confirmed") |
| Label Small | 12 / 16 | 600 | Icon-adjacent micro-labels |

---

## 3. Spacing

Tailwind's default 4px-based scale — deliberate deviation from FAA's 8dp-primitive scale, chosen because this stack outputs Tailwind classes natively and matching the default scale removes a translation step.

| Token | Value | Usage |
|---|---|---|
| `spacing.compact` | 4px | Icon-to-label gaps, chip padding |
| `spacing.tight` | 8px | Related-element gaps inside a component |
| `spacing.default` | 16px | Card padding, form field gaps |
| `spacing.comfortable` | 24px | Gaps between cards in a list/grid |
| `spacing.section` | 32px | Gaps between page sections |
| `spacing.page` | 48px | Page-level top/bottom padding |
| `spacing.page-large` | 64px | Hero/landing section padding |

## 4. Shape

Formalizes the brief's "rounded corners (`rounded-xl`)" note.

| Token | Value (Tailwind) | Usage |
|---|---|---|
| `shape.input` | 8px (`rounded-lg`) | Text inputs, selects |
| `shape.button` | 8px (`rounded-lg`) | Standard buttons |
| `shape.button-pill` | 9999px (`rounded-full`) | Optional pill variant for primary CTAs |
| `shape.card` | 12px (`rounded-xl`) | Tutor/request cards |
| `shape.modal` | 16px (`rounded-2xl`) | Modals, sheets |
| `shape.avatar` | 9999px (`rounded-full`) | Profile photos |
| `shape.badge` | 9999px (`rounded-full`) | Status pills |

## 5. Elevation

Literal Tailwind shadow values rather than M3's full tonal-elevation system (which shifts surface *color* per elevation level) — light, approachable shadows, Tailwind-native.

| Token | Tailwind class | CSS value | Usage |
|---|---|---|---|
| `elevation.card` | `shadow-sm` | `0 1px 2px 0 rgb(0 0 0 / 0.05)` | Tutor/request cards |
| `elevation.modal` | `shadow-lg` | `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` | Booking confirmation, video call launch |

## 5.1 Motion

Short, calm, tutoring-friendly. Motion explains where things came from. It never decorates a screen the user is trying to use.

| Token | Value | Usage |
|---|---|---|
| `motion.duration.instant` | 100ms | Hover, press and focus feedback |
| `motion.duration.short` | 200ms | Buttons, tags, small reveals |
| `motion.duration.medium` | 300ms | Cards, panels, section fade-ins |
| `motion.duration.long` | 500ms | Landing hero entrance |
| `motion.duration.ambient` | 4000ms | One looping background drift (R-07 caps loops at 5 seconds) |
| `motion.easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default for movement on screen |
| `motion.easing.decelerate` | `cubic-bezier(0, 0, 0, 1)` | Elements entering |
| `motion.easing.accelerate` | `cubic-bezier(0.3, 0, 1, 1)` | Elements leaving |
| `motion.stagger` | 80ms | Delay between siblings in a reveal. Max 6 siblings |

Rules:
- Travel distance uses the spacing tokens: `spacing.tight` (8px), `spacing.default` (16px) or `spacing.comfortable` (24px). There is no separate distance token.
- Animate `transform` and `opacity` only. Never animate width, height, top, left, margin or colour.
- Enter with `decelerate`, leave with `accelerate`, everything else with `standard`.
- Under `prefers-reduced-motion: reduce`, every duration resolves to near zero and `stagger` to zero. Looping animations are removed with `motion-reduce:animate-none`. Content stays fully readable.

---

## 6. Deviations from M3 spec (documented, matching prior projects' practice)

1. **Tertiary carries CTA duty, not Primary.** Coral (action) is deliberately separated from Indigo (brand/trust).
2. **Two accessibility corrections:** white text fails on both Tertiary (2.26:1) and Error (3.76:1) fills — both use dark (`#111827`) text instead.
3. **Secondary is proposed, not brief-specified** — a muted indigo derived at ~30% chroma. Confirm or swap.
4. **Success/Warning are custom M3 extensions**, not official roles — added in M3's own container/on-container pattern.
5. **Type scale condensed** to 7 sizes × 3 weights instead of M3's full range; several roles intentionally share pixel values.
6. **Spacing uses Tailwind's 4px scale**, not FAA's 8dp scale — a per-project choice, not a system-wide rule change.
7. **Elevation uses literal Tailwind shadow values**, not M3's tonal elevation overlays — prioritizes Tailwind handoff friction over full M3 fidelity.

**Open items:** Dark theme isn't built here (brief only specified a light UI) — M3's tonal system can generate dark-theme roles from the same key colors at no real extra cost if this is ever needed. Secondary color is a derived placeholder pending confirmation.

---

## 7. CSS custom properties

```css
:root {
  /* Primary — brand/trust */
  --color-primary: #4F46E5;
  --color-on-primary: #FFFFFF;
  --color-primary-container: #E3E2F3;
  --color-on-primary-container: #131047;
  --color-inverse-primary: #AAA6F2;

  /* Secondary — muted indigo (derived; confirm with design) */
  --color-secondary: #565383;
  --color-on-secondary: #FFFFFF;
  --color-secondary-container: #E8E8ED;
  --color-on-secondary-container: #262537;

  /* Tertiary — CTA / accent (coral) */
  --color-tertiary: #FB923C;
  --color-on-tertiary: #111827;
  --color-tertiary-container: #F5EAE0;
  --color-on-tertiary-container: #4F2808;

  /* Error */
  --color-error: #EF4444;
  --color-on-error: #111827;
  --color-error-container: #F4E1E1;
  --color-on-error-container: #4A0C0C;

  /* Success (custom M3 extension) */
  --color-success: #22C55E;
  --color-on-success: #111827;
  --color-success-container: #E3F3E9;
  --color-on-success-container: #114524;

  /* Warning (custom M3 extension) */
  --color-warning: #F59E0B;
  --color-on-warning: #111827;
  --color-warning-container: #F5EDE0;
  --color-on-warning-container: #4D3409;

  /* Neutral / surface */
  --color-surface: #F9FAFB;
  --color-background: #F9FAFB;
  --color-on-surface: #111827;
  --color-on-background: #111827;
  --color-on-surface-variant: #6B7280;
  --color-surface-dim: #E0E4EB;
  --color-surface-bright: #F9FAFB;
  --color-surface-container-lowest: #FFFFFF;
  --color-surface-container-low: #F6F7F9;
  --color-surface-container: #F2F3F5;
  --color-surface-container-high: #EAECF0;
  --color-surface-container-highest: #E4E7EC;
  --color-outline: #7182A7;
  --color-outline-variant: #D1D6E0;
  --color-inverse-surface: #212836;
  --color-inverse-on-surface: #F9FAFB;
  --color-scrim: #000000;
  --color-shadow: #000000;
  --color-surface-tint: #4F46E5;

  /* Spacing */
  --spacing-compact: 4px;
  --spacing-tight: 8px;
  --spacing-default: 16px;
  --spacing-comfortable: 24px;
  --spacing-section: 32px;
  --spacing-page: 48px;
  --spacing-page-large: 64px;

  /* Shape */
  --radius-input: 8px;
  --radius-button: 8px;
  --radius-button-pill: 9999px;
  --radius-card: 12px;
  --radius-modal: 16px;

  /* Elevation */
  --shadow-card: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-modal: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);

  /* Motion */
  --motion-duration-instant: 100ms;
  --motion-duration-short: 200ms;
  --motion-duration-medium: 300ms;
  --motion-duration-long: 500ms;
  --motion-duration-ambient: 4000ms;
  --motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
  --motion-easing-decelerate: cubic-bezier(0, 0, 0, 1);
  --motion-easing-accelerate: cubic-bezier(0.3, 0, 1, 1);
  --motion-stagger: 80ms;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --motion-duration-instant: 0.01ms;
    --motion-duration-short: 0.01ms;
    --motion-duration-medium: 0.01ms;
    --motion-duration-long: 0.01ms;
    --motion-duration-ambient: 0.01ms;
    --motion-stagger: 0ms;
  }
}
```

## 8. Tailwind config (`theme.extend`)

```js
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#4F46E5', on: '#FFFFFF', container: '#E3E2F3', onContainer: '#131047', inverse: '#AAA6F2' },
        secondary: { DEFAULT: '#565383', on: '#FFFFFF', container: '#E8E8ED', onContainer: '#262537' },
        tertiary: { DEFAULT: '#FB923C', on: '#111827', container: '#F5EAE0', onContainer: '#4F2808' },
        error: { DEFAULT: '#EF4444', on: '#111827', container: '#F4E1E1', onContainer: '#4A0C0C' },
        success: { DEFAULT: '#22C55E', on: '#111827', container: '#E3F3E9', onContainer: '#114524' },
        warning: { DEFAULT: '#F59E0B', on: '#111827', container: '#F5EDE0', onContainer: '#4D3409' },
        surface: {
          DEFAULT: '#F9FAFB',
          dim: '#E0E4EB',
          bright: '#F9FAFB',
          containerLowest: '#FFFFFF',
          containerLow: '#F6F7F9',
          container: '#F2F3F5',
          containerHigh: '#EAECF0',
          containerHighest: '#E4E7EC',
        },
        onSurface: '#111827',
        onSurfaceVariant: '#6B7280',
        outline: '#7182A7',
        outlineVariant: '#D1D6E0',
        inverseSurface: '#212836',
        inverseOnSurface: '#F9FAFB',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['14px', { lineHeight: '20px' }],
        base: ['16px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['24px', { lineHeight: '32px' }],
        '3xl': ['32px', { lineHeight: '40px' }],
        '4xl': ['40px', { lineHeight: '48px' }],
      },
      spacing: {
        compact: '4px',
        tight: '8px',
        default: '16px',
        comfortable: '24px',
        section: '32px',
        page: '48px',
        pageLarge: '64px',
      },
      borderRadius: {
        input: '8px',
        button: '8px',
        buttonPill: '9999px',
        card: '12px',
        modal: '16px',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        modal: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      },
      transitionDuration: {
        instant: '100ms',
        short: '200ms',
        medium: '300ms',
        long: '500ms',
        ambient: '4000ms',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        decelerate: 'cubic-bezier(0, 0, 0, 1)',
        accelerate: 'cubic-bezier(0.3, 0, 1, 1)',
      },
    },
  },
};
```

## 9. Component defaults

| Component | Fill | Text | Radius | Shadow |
|---|---|---|---|---|
| Primary CTA button | `tertiary` | `on-tertiary` | `button` (8px) | none (flat) |
| Secondary button | `secondary` or outline w/ `outline` border | `on-secondary` / `primary` | `button` (8px) | none |
| Tutor/request card | `surface-container-low` | `on-surface` | `card` (12px) | `card` |
| Status pill — pending | `warning-container` | `on-warning-container` | full | none |
| Status pill — confirmed | `success-container` | `on-success-container` | full | none |
| Status pill — cancelled | `error-container` | `on-error-container` | full | none |
| Modal / booking confirmation | `surface-container-lowest` | `on-surface` | `modal` (16px) | `modal` |

---

## 10. Raw design tokens (W3C Design Tokens format)

Source of truth if wiring up Style Dictionary or another token pipeline — ref/sys two-tier, same architecture as the portfolio and FindAnArtisan projects. Everything above is a direct, ready-to-paste projection of these same values.

### 10.1 Color tokens

```json
{
  "peerconnect": {
    "color": {
      "ref": {
        "indigo": { "base": "#4F46E5", "on": "#FFFFFF", "container": "#E3E2F3", "onContainer": "#131047", "light": "#AAA6F2" },
        "mutedIndigo": { "base": "#565383", "on": "#FFFFFF", "container": "#E8E8ED", "onContainer": "#262537" },
        "coral": { "base": "#FB923C", "on": "#111827", "container": "#F5EAE0", "onContainer": "#4F2808" },
        "red": { "base": "#EF4444", "on": "#111827", "container": "#F4E1E1", "onContainer": "#4A0C0C" },
        "green": { "base": "#22C55E", "on": "#111827", "container": "#E3F3E9", "onContainer": "#114524" },
        "amber": { "base": "#F59E0B", "on": "#111827", "container": "#F5EDE0", "onContainer": "#4D3409" },
        "neutral": {
          "900": "#111827", "500": "#6B7280", "100": "#F9FAFB",
          "surfaceDim": "#E0E4EB", "surfaceContainerLowest": "#FFFFFF",
          "surfaceContainerLow": "#F6F7F9", "surfaceContainer": "#F2F3F5",
          "surfaceContainerHigh": "#EAECF0", "surfaceContainerHighest": "#E4E7EC",
          "outline": "#7182A7", "outlineVariant": "#D1D6E0",
          "inverseSurface": "#212836"
        },
        "base": { "white": "#FFFFFF", "black": "#000000" }
      },
      "sys": {
        "light": {
          "primary": { "$value": "{peerconnect.color.ref.indigo.base}", "$type": "color" },
          "onPrimary": { "$value": "{peerconnect.color.ref.indigo.on}", "$type": "color" },
          "primaryContainer": { "$value": "{peerconnect.color.ref.indigo.container}", "$type": "color" },
          "onPrimaryContainer": { "$value": "{peerconnect.color.ref.indigo.onContainer}", "$type": "color" },
          "inversePrimary": { "$value": "{peerconnect.color.ref.indigo.light}", "$type": "color" },

          "secondary": { "$value": "{peerconnect.color.ref.mutedIndigo.base}", "$type": "color" },
          "onSecondary": { "$value": "{peerconnect.color.ref.mutedIndigo.on}", "$type": "color" },
          "secondaryContainer": { "$value": "{peerconnect.color.ref.mutedIndigo.container}", "$type": "color" },
          "onSecondaryContainer": { "$value": "{peerconnect.color.ref.mutedIndigo.onContainer}", "$type": "color" },

          "tertiary": { "$value": "{peerconnect.color.ref.coral.base}", "$type": "color", "$description": "CTA / accent action color (Book Session, Post Request)" },
          "onTertiary": { "$value": "{peerconnect.color.ref.coral.on}", "$type": "color", "$description": "Dark text required — white on coral fails WCAG AA (2.26:1)" },
          "tertiaryContainer": { "$value": "{peerconnect.color.ref.coral.container}", "$type": "color" },
          "onTertiaryContainer": { "$value": "{peerconnect.color.ref.coral.onContainer}", "$type": "color" },

          "error": { "$value": "{peerconnect.color.ref.red.base}", "$type": "color", "$description": "Cancellations, report/block actions" },
          "onError": { "$value": "{peerconnect.color.ref.red.on}", "$type": "color", "$description": "Dark text required — white on error fails WCAG AA (3.76:1); dark text passes at 4.71:1 (use bold/large-only if white is required)" },
          "errorContainer": { "$value": "{peerconnect.color.ref.red.container}", "$type": "color" },
          "onErrorContainer": { "$value": "{peerconnect.color.ref.red.onContainer}", "$type": "color" },

          "success": { "$value": "{peerconnect.color.ref.green.base}", "$type": "color", "$description": "Confirmed bookings, completed sessions (custom M3 extension role)" },
          "onSuccess": { "$value": "{peerconnect.color.ref.green.on}", "$type": "color" },
          "successContainer": { "$value": "{peerconnect.color.ref.green.container}", "$type": "color" },
          "onSuccessContainer": { "$value": "{peerconnect.color.ref.green.onContainer}", "$type": "color" },

          "warning": { "$value": "{peerconnect.color.ref.amber.base}", "$type": "color", "$description": "Pending requests, unconfirmed slots (custom M3 extension role)" },
          "onWarning": { "$value": "{peerconnect.color.ref.amber.on}", "$type": "color" },
          "warningContainer": { "$value": "{peerconnect.color.ref.amber.container}", "$type": "color" },
          "onWarningContainer": { "$value": "{peerconnect.color.ref.amber.onContainer}", "$type": "color" },

          "surface": { "$value": "{peerconnect.color.ref.neutral.100}", "$type": "color" },
          "onSurface": { "$value": "{peerconnect.color.ref.neutral.900}", "$type": "color" },
          "surfaceVariant": { "$value": "{peerconnect.color.ref.neutral.surfaceContainerHighest}", "$type": "color" },
          "onSurfaceVariant": { "$value": "{peerconnect.color.ref.neutral.500}", "$type": "color" },
          "surfaceDim": { "$value": "{peerconnect.color.ref.neutral.surfaceDim}", "$type": "color" },
          "surfaceBright": { "$value": "{peerconnect.color.ref.neutral.100}", "$type": "color" },
          "surfaceContainerLowest": { "$value": "{peerconnect.color.ref.neutral.surfaceContainerLowest}", "$type": "color" },
          "surfaceContainerLow": { "$value": "{peerconnect.color.ref.neutral.surfaceContainerLow}", "$type": "color" },
          "surfaceContainer": { "$value": "{peerconnect.color.ref.neutral.surfaceContainer}", "$type": "color" },
          "surfaceContainerHigh": { "$value": "{peerconnect.color.ref.neutral.surfaceContainerHigh}", "$type": "color" },
          "surfaceContainerHighest": { "$value": "{peerconnect.color.ref.neutral.surfaceContainerHighest}", "$type": "color" },
          "background": { "$value": "{peerconnect.color.ref.neutral.100}", "$type": "color" },
          "onBackground": { "$value": "{peerconnect.color.ref.neutral.900}", "$type": "color" },
          "outline": { "$value": "{peerconnect.color.ref.neutral.outline}", "$type": "color" },
          "outlineVariant": { "$value": "{peerconnect.color.ref.neutral.outlineVariant}", "$type": "color" },
          "inverseSurface": { "$value": "{peerconnect.color.ref.neutral.inverseSurface}", "$type": "color" },
          "inverseOnSurface": { "$value": "{peerconnect.color.ref.neutral.100}", "$type": "color" },
          "scrim": { "$value": "{peerconnect.color.ref.base.black}", "$type": "color" },
          "shadow": { "$value": "{peerconnect.color.ref.base.black}", "$type": "color" },
          "surfaceTint": { "$value": "{peerconnect.color.ref.indigo.base}", "$type": "color" }
        }
      }
    }
  }
}
```

### 10.2 Typography tokens

```json
{
  "peerconnect": {
    "typography": {
      "ref": {
        "fontFamily": {
          "sans": { "$value": "Manrope, Inter, ui-sans-serif, system-ui, sans-serif", "$type": "fontFamily", "$description": "Primary pick: Manrope (warmer/rounder, fits 'study app' tone). Inter is an equally valid, more neutral swap — both free, both next/font-optimized." }
        },
        "fontSize": { "12": {"$value":"12px","$type":"dimension"}, "14": {"$value":"14px","$type":"dimension"}, "16": {"$value":"16px","$type":"dimension"}, "20": {"$value":"20px","$type":"dimension"}, "24": {"$value":"24px","$type":"dimension"}, "32": {"$value":"32px","$type":"dimension"}, "40": {"$value":"40px","$type":"dimension"} },
        "lineHeight": { "16": {"$value":"16px","$type":"dimension"}, "20": {"$value":"20px","$type":"dimension"}, "24": {"$value":"24px","$type":"dimension"}, "28": {"$value":"28px","$type":"dimension"}, "32": {"$value":"32px","$type":"dimension"}, "40": {"$value":"40px","$type":"dimension"}, "48": {"$value":"48px","$type":"dimension"} },
        "fontWeight": { "regular": {"$value":400,"$type":"fontWeight"}, "semibold": {"$value":600,"$type":"fontWeight"}, "bold": {"$value":700,"$type":"fontWeight"} }
      },
      "sys": {
        "displayLarge":   {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.40}","lineHeight":"{peerconnect.typography.ref.lineHeight.48}","fontWeight":"{peerconnect.typography.ref.fontWeight.bold}"}},
        "displayMedium":  {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.32}","lineHeight":"{peerconnect.typography.ref.lineHeight.40}","fontWeight":"{peerconnect.typography.ref.fontWeight.bold}"}},
        "displaySmall":   {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.32}","lineHeight":"{peerconnect.typography.ref.lineHeight.40}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"}},
        "headlineLarge":  {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.24}","lineHeight":"{peerconnect.typography.ref.lineHeight.32}","fontWeight":"{peerconnect.typography.ref.fontWeight.bold}"}},
        "headlineMedium": {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.24}","lineHeight":"{peerconnect.typography.ref.lineHeight.32}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"}},
        "headlineSmall":  {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.20}","lineHeight":"{peerconnect.typography.ref.lineHeight.28}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"}},
        "titleLarge":     {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.20}","lineHeight":"{peerconnect.typography.ref.lineHeight.28}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"}},
        "titleMedium":    {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.16}","lineHeight":"{peerconnect.typography.ref.lineHeight.24}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"}},
        "titleSmall":     {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.14}","lineHeight":"{peerconnect.typography.ref.lineHeight.20}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"}},
        "bodyLarge":      {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.16}","lineHeight":"{peerconnect.typography.ref.lineHeight.24}","fontWeight":"{peerconnect.typography.ref.fontWeight.regular}"}},
        "bodyMedium":     {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.14}","lineHeight":"{peerconnect.typography.ref.lineHeight.20}","fontWeight":"{peerconnect.typography.ref.fontWeight.regular}"}},
        "bodySmall":      {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.12}","lineHeight":"{peerconnect.typography.ref.lineHeight.16}","fontWeight":"{peerconnect.typography.ref.fontWeight.regular}"}},
        "labelLarge":     {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.14}","lineHeight":"{peerconnect.typography.ref.lineHeight.20}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"},"$description":"Buttons, tab labels"},
        "labelMedium":    {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.12}","lineHeight":"{peerconnect.typography.ref.lineHeight.16}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"},"$description":"Status pills / tags, e.g. Pending, Confirmed"},
        "labelSmall":     {"$type":"typography","$value":{"fontFamily":"{peerconnect.typography.ref.fontFamily.sans}","fontSize":"{peerconnect.typography.ref.fontSize.12}","lineHeight":"{peerconnect.typography.ref.lineHeight.16}","fontWeight":"{peerconnect.typography.ref.fontWeight.semibold}"},"$description":"Micro-labels beside icons"}
      }
    }
  }
}
```

### 10.3 Spacing / shape / elevation tokens

```json
{
  "peerconnect": {
    "spacing": {
      "ref": {"4":{"$value":"4px","$type":"dimension"},"8":{"$value":"8px","$type":"dimension"},"12":{"$value":"12px","$type":"dimension"},"16":{"$value":"16px","$type":"dimension"},"24":{"$value":"24px","$type":"dimension"},"32":{"$value":"32px","$type":"dimension"},"48":{"$value":"48px","$type":"dimension"},"64":{"$value":"64px","$type":"dimension"}},
      "sys": {
        "compact":  {"$value":"{peerconnect.spacing.ref.4}","$type":"dimension","$description":"Icon-to-label gaps, chip padding"},
        "tight":    {"$value":"{peerconnect.spacing.ref.8}","$type":"dimension","$description":"Related-element gaps inside a component"},
        "default":  {"$value":"{peerconnect.spacing.ref.16}","$type":"dimension","$description":"Standard card padding, form field gaps"},
        "comfortable": {"$value":"{peerconnect.spacing.ref.24}","$type":"dimension","$description":"Gaps between cards in a list/grid"},
        "section":  {"$value":"{peerconnect.spacing.ref.32}","$type":"dimension","$description":"Gaps between page sections"},
        "page":     {"$value":"{peerconnect.spacing.ref.48}","$type":"dimension","$description":"Page-level top/bottom padding, desktop"},
        "pageLarge":{"$value":"{peerconnect.spacing.ref.64}","$type":"dimension","$description":"Hero/landing section padding"}
      }
    },
    "shape": {
      "ref": {"6":{"$value":"6px","$type":"dimension"},"8":{"$value":"8px","$type":"dimension"},"12":{"$value":"12px","$type":"dimension"},"16":{"$value":"16px","$type":"dimension"},"full":{"$value":"9999px","$type":"dimension"}},
      "sys": {
        "input":  {"$value":"{peerconnect.shape.ref.8}","$type":"dimension"},
        "button": {"$value":"{peerconnect.shape.ref.8}","$type":"dimension"},
        "buttonPill": {"$value":"{peerconnect.shape.ref.full}","$type":"dimension","$description":"Optional pill variant for primary CTAs"},
        "card":   {"$value":"{peerconnect.shape.ref.12}","$type":"dimension"},
        "modal":  {"$value":"{peerconnect.shape.ref.16}","$type":"dimension"},
        "avatar": {"$value":"{peerconnect.shape.ref.full}","$type":"dimension"},
        "badge":  {"$value":"{peerconnect.shape.ref.full}","$type":"dimension"}
      }
    },
    "elevation": {
      "ref": {
        "sm": {"$value":"0 1px 2px 0 rgb(0 0 0 / 0.05)","$type":"shadow"},
        "lg": {"$value":"0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)","$type":"shadow"}
      },
      "sys": {
        "card":  {"$value":"{peerconnect.elevation.ref.sm}","$type":"shadow","$description":"Tutor/request cards — barely-there elevation"},
        "modal": {"$value":"{peerconnect.elevation.ref.lg}","$type":"shadow","$description":"Booking confirmation, video call launch overlay"}
      }
    }
  }
}
```

### 10.4 Motion tokens

```json
{
  "peerconnect": {
    "motion": {
      "sys": {
        "duration": {
          "instant": {"$value":"100ms","$type":"duration","$description":"Hover, press and focus feedback"},
          "short":   {"$value":"200ms","$type":"duration","$description":"Buttons, tags, small reveals"},
          "medium":  {"$value":"300ms","$type":"duration","$description":"Cards, panels, section fade-ins"},
          "long":    {"$value":"500ms","$type":"duration","$description":"Landing hero entrance"},
          "ambient": {"$value":"4000ms","$type":"duration","$description":"One looping background drift. R-07 caps any loop at 5 seconds"}
        },
        "easing": {
          "standard":   {"$value":[0.2,0,0,1],"$type":"cubicBezier","$description":"Default for movement on screen"},
          "decelerate": {"$value":[0,0,0,1],"$type":"cubicBezier","$description":"Elements entering"},
          "accelerate": {"$value":[0.3,0,1,1],"$type":"cubicBezier","$description":"Elements leaving"}
        },
        "stagger": {"$value":"80ms","$type":"duration","$description":"Delay between siblings in a reveal. Max 6 siblings"}
      }
    }
  }
}
```
