# PeerConnect Design System — Color System & CSS Variables Guide

This guide documents the **PeerConnect Color System**, its **Material Design 3 (M3) role architecture**, and how to convert and utilize the design tokens as **CSS Custom Properties** via the provided JavaScript conversion tool.

---

## 1. Color System Architecture

PeerConnect adapts the **Material Design 3 (M3)** color role model ([m3.material.io/styles/color/roles](https://m3.material.io/styles/color/roles)) to project-specific brand requirements. Every color token is literal and mapped directly to concrete UI responsibilities.

### 1.1 Key Architectural Decision: Action vs Brand Decoupling

In standard Material Design 3, `Primary` is typically both the brand identifier and the main CTA color. **PeerConnect deliberately splits these two duties:**

```
┌─────────────────────────────────────────────────────────────┐
│                    PEERCONNECT COLOR SPLIT                  │
├──────────────────────────────┬──────────────────────────────┤
│  PRIMARY (Indigo #4F46E5)    │  TERTIARY (Coral #FB923C)    │
│  • Brand Identity            │  • Primary CTA Buttons       │
│  • Navigation / Active Tabs  │  • "Book Session"            │
│  • Links & Hyperlinks        │  • "Post Request"            │
│  • Focus Rings & Outlines    │  • High-impact User Actions  │
│  ❌ NEVER use for buttons    │  ✅ The primary action fill  │
└──────────────────────────────┴──────────────────────────────┘
```

---

## 2. Color Roles & UI Mapping

### 2.1 Primary — Indigo (Brand & Trust)
Used for brand marks, links, focus rings, and active navigation indicators. **Do not use for CTA buttons.**

| Role | CSS Variable | Hex | Contrast | UI Usage |
|---|---|---|---|---|
| `primary` | `--color-primary` | `#4F46E5` | — | Brand logos, focus rings, active nav links |
| `on-primary` | `--color-on-primary` | `#FFFFFF` | 6.29:1 ✅ | Text/icons on filled primary elements |
| `primary-container` | `--color-primary-container` | `#E3E2F3` | — | Selected chip & tab backgrounds |
| `on-primary-container` | `--color-on-primary-container` | `#131047` | 13.78:1 ✅ | Text/icons on primary container |
| `inverse-primary` | `--color-inverse-primary` | `#AAA6F2` | 6.65:1 ✅ | Primary accents on dark toasts/snackbars |

### 2.2 Secondary — Muted Indigo (Low-Emphasis Actions)
Desaturated indigo (~30% chroma) used for low-emphasis action items, secondary buttons, and unselected chips.

| Role | CSS Variable | Hex | Contrast | UI Usage |
|---|---|---|---|---|
| `secondary` | `--color-secondary` | `#565383` | — | Secondary buttons, unselected chips |
| `on-secondary` | `--color-on-secondary` | `#FFFFFF` | 7.09:1 ✅ | Text/icons on secondary fills |
| `secondary-container` | `--color-secondary-container` | `#E8E8ED` | — | Subtle selected states |
| `on-secondary-container` | `--color-on-secondary-container` | `#262537` | 12.26:1 ✅ | Text on secondary container |

### 2.3 Tertiary — Coral (Primary CTA / Action)
**The dedicated action color for PeerConnect.** Applied to primary CTAs such as "Book Session" and "Post Request".

| Role | CSS Variable | Hex | Contrast | UI Usage |
|---|---|---|---|---|
| `tertiary` | `--color-tertiary` | `#FB923C` | — | Primary CTA buttons, action badges |
| `on-tertiary` | `--color-on-tertiary` | `#111827` | 7.84:1 ✅ | **Dark text** on filled tertiary (Mandatory) |
| `tertiary-container` | `--color-tertiary-container` | `#F5EAE0` | — | CTA-adjacent banners, highlight cards |
| `on-tertiary-container` | `--color-on-tertiary-container` | `#4F2808` | 10.81:1 ✅ | Text on tertiary container |

> [!CAUTION]
> **WCAG AA Compliance Warning:** White text on Coral (`#FB923C`) yields a contrast ratio of only **2.26:1**, failing WCAG AA. **Always use `--color-on-tertiary` (`#111827`) for text and icons on tertiary buttons.**

### 2.4 Error — Red (Destructive Actions)
Used for cancellations, report/block actions, and validation errors.

| Role | CSS Variable | Hex | Contrast | UI Usage |
|---|---|---|---|---|
| `error` | `--color-error` | `#EF4444` | — | Destructive buttons, error indicators |
| `on-error` | `--color-on-error` | `#111827` | 4.71:1 ✅ | **Dark text** on filled error (Mandatory) |
| `error-container` | `--color-error-container` | `#F4E1E1` | — | Destructive confirmation banners |
| `on-error-container` | `--color-on-error-container` | `#4A0C0C` | 12.38:1 ✅ | Text on error container |

> [!CAUTION]
> **WCAG AA Compliance Warning:** White text on `#EF4444` is only **3.76:1** (fails AA for normal body text). Use dark text (`--color-on-error`: `#111827`) which passes at 4.71:1.

### 2.5 Success & Warning (Custom M3 Extension)
Extended using the exact same 4-token container/on-container architecture as standard M3 roles:

| Role | CSS Variable | Hex | Contrast | UI Usage |
|---|---|---|---|---|
| `success` | `--color-success` | `#22C55E` | — | Confirmed bookings, completed sessions |
| `on-success` | `--color-on-success` | `#111827` | 7.79:1 ✅ | Text on filled success |
| `success-container` | `--color-success-container` | `#E3F3E9` | — | Confirmed status pill background, success toast |
| `on-success-container` | `--color-on-success-container` | `#114524` | 9.61:1 ✅ | Text on success pill / container |
| `warning` | `--color-warning` | `#F59E0B` | — | Pending tutor requests, unconfirmed slots |
| `on-warning` | `--color-on-warning` | `#111827` | 8.26:1 ✅ | Text on filled warning |
| `warning-container` | `--color-warning-container` | `#F5EDE0` | — | Pending status pill background |
| `on-warning-container` | `--color-on-warning-container` | `#4D3409` | 9.98:1 ✅ | Text on warning pill / container |

### 2.6 Surface & Neutral Roles
Hierarchical elevation system for flat surfaces, inputs, and overlays:

| Role | CSS Variable | Hex | UI Usage |
|---|---|---|---|
| `surface` / `background` | `--color-surface` | `#F9FAFB` | Page background |
| `on-surface` | `--color-on-surface` | `#111827` | Primary body text (16.98:1 contrast) |
| `on-surface-variant` | `--color-on-surface-variant` | `#6B7280` | Secondary text, timestamps (4.63:1) |
| `surface-dim` | `--color-surface-dim` | `#E0E4EB` | Recessed background sections |
| `surface-container-lowest` | `--color-surface-container-lowest` | `#FFFFFF` | Input fields, pure white modals |
| `surface-container-low` | `--color-surface-container-low` | `#F6F7F9` | Tutor and session card backgrounds |
| `surface-container` | `--color-surface-container` | `#F2F3F5` | Default card fill |
| `surface-container-high` | `--color-surface-container-high` | `#EAECF0` | Hover states, nested cards |
| `surface-container-highest`| `--color-surface-container-highest`| `#E4E7EC` | Top-level elevated flat surfaces |
| `outline` | `--color-outline` | `#7182A7` | Input borders, active dividers |
| `outline-variant` | `--color-outline-variant` | `#D1D6E0` | Subtle card borders, disabled outlines |
| `inverse-surface` | `--color-inverse-surface` | `#212836` | Dark snackbar / toast backgrounds |
| `inverse-on-surface` | `--color-inverse-on-surface` | `#F9FAFB` | Text on inverse snackbars |
| `scrim` / `shadow` | `--color-scrim` / `--color-shadow` | `#000000` | Modal backdrops and drop shadows |

---

## 3. Token Conversion Script (`convert-tokens-to-css.js`)

A dedicated, zero-dependency Node.js script converts the raw markdown and W3C token structures in `DESIGN.md PeerConnect` into clean CSS custom properties.

### 3.1 Running the Script

```bash
# Run with default paths
node convert-tokens-to-css.js

# Specify custom input and output files
node convert-tokens-to-css.js --input "./DESIGN.md PeerConnect" --output "./styles/peerconnect-tokens.css"

# Export tokens to JSON dictionary as well
node convert-tokens-to-css.js --json "./styles/tokens.json"

# View CLI options
node convert-tokens-to-css.js --help
```

### 3.2 Programmatic Usage

```javascript
import { convertDesignTokens } from './convert-tokens-to-css.js';

const { tokens, cssContent } = await convertDesignTokens({
  inputFile: './DESIGN.md PeerConnect',
  outputCssFile: './styles/peerconnect-tokens.css',
  outputJsonFile: './styles/tokens.json',
  includeRgbTriplets: true,
  includeComponentUtilities: true,
});
```

---

## 4. How to Use the Generated CSS Variables

### 4.1 Importing in HTML or CSS
Link the generated stylesheet into your application root:

```html
<link rel="stylesheet" href="/styles/peerconnect-tokens.css" />
```

Or inside your main `globals.css` / `index.css`:

```css
@import './styles/peerconnect-tokens.css';
```

### 4.2 Component Styling Examples

#### Primary CTA Button ("Book Session")
```css
.btn-book-session {
  background-color: var(--color-tertiary);
  color: var(--color-on-tertiary); /* Enforces WCAG AA dark text */
  border-radius: var(--radius-button); /* 8px */
  padding: var(--spacing-tight) var(--spacing-default);
  font-family: var(--font-sans);
  font-size: var(--type-label-large-size);
  font-weight: var(--type-label-large-weight); /* 600 */
  border: none;
  cursor: pointer;
}
```

#### Status Pill — Confirmed Booking
```css
.badge-confirmed {
  background-color: var(--color-success-container);
  color: var(--color-on-success-container);
  border-radius: var(--radius-badge); /* 9999px */
  font-size: var(--type-label-medium-size); /* 12px */
  font-weight: var(--type-label-medium-weight); /* 600 */
  padding: 2px var(--spacing-tight);
}
```

#### Alpha Transparency with RGB Channels
Use the companion `-rgb` channels for dynamic opacity overlays without losing token synchronization:

```css
.focus-ring {
  box-shadow: 0 0 0 4px rgba(var(--color-primary-rgb), 0.25);
}

.modal-backdrop {
  background-color: rgba(var(--color-scrim-rgb), 0.4);
}
```

---

## 5. Summary of System Rules

1. **Coral (`tertiary`) = Action**: All main CTAs ("Book Session", "Post Request").
2. **Indigo (`primary`) = Brand / Nav**: Focus rings, links, brand badges. Never use for action buttons.
3. **Contrast Integrity**: Always pair `tertiary` with `on-tertiary` (`#111827`) and `error` with `on-error` (`#111827`).
4. **Button Typography**: Always `font-weight: 600` (`font-semibold`).
5. **Card Radii**: Default `var(--radius-card)` is `12px` (`rounded-xl`).
