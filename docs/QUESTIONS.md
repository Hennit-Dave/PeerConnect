# QUESTIONS.md — open items for Dave

U-05 format. Append only; do not delete answered items — mark them answered.

---

## Answered (2026-12-01)

### Signed-in `/` redirect in Phase 1

```
Blocked on: AGENTS.md sends signed-in users from `/` to `/requests`, which is Phase 2
I read: AGENTS.md Routes; P-01; R-04
Options: A) Redirect to own `/profile/[userId]` B) Redirect to `/guidelines`
Recommend: A — profile is the only signed-in Phase 1 destination that is not onboarding
Meanwhile: Building other Phase 1 work; `/` signed-out still goes to `/login`
```

**Answer:** A. Signed-in `/` redirects to the user's own `/profile/[userId]` until Phase 2.

### DB-10 vs middleware eligibility fields

```
Blocked on: Middleware needs age_eligibility_confirmed and policy_accepted_at; DB-10 forbids exposing those for other users
I read: DB-10, DB-12, N-01, N-05
Options: A) SECURITY DEFINER get_own_eligibility() for auth.uid() only, with column-level SELECT on public profile columns B) Weaken DB-10
Recommend: A — preserves DB-10
Meanwhile: Designing grants and policies around A
```

**Answer:** A. `get_own_eligibility()` follows DB-12 (fixed `search_path`, execute revoked from public and anon, granted to authenticated). Reads only `auth.uid()`'s own row. Covered by a pgTAP test.

### Google "G" icon vs UP-06

```
Blocked on: Google G icon vs UP-06 (no third-party or hand-drawn brand artwork)
I read: UP-06, UP-07, DS-16, PRD §1 (Google OAuth)
Options: A) Inline Google's official artwork as one component B) Text-only Google button C) Draw a stand-in
Recommend: A — Google's brand rules require its own artwork and forbid redrawing or recolouring it
Meanwhile: Google button stays text-only until the artwork arrives
```

**Resolved:** Dave approved option A. The official Google artwork is inlined as one component, `src/components/ui/google-mark.tsx` (2026-12-01). The exception covers that file only. Its paths and colours stay outside the design tokens and are never edited.

### Password reset (not in PRD §1)

```
Blocked on: PRD §1 lists email/password and Google sign-in but says nothing about resetting a password
I read: PRD §1, R-04, N-19, N-01, SEC-04
Options: A) Build reset as views inside /login using Supabase Auth's own reset email B) Leave reset out
Recommend: A — no new route, table, column or dependency; the reset email is Supabase Auth's own (N-19)
Meanwhile: Sign-in and sign-up unchanged
```

**Resolved:** Dave asked for it in chat (2026-12-01) and chose A. Views live in `/login` (`?view=forgot`, `?view=set-password`); the reset link returns through `/auth/callback`. The proxy is unchanged: `/login` is exempt (R-04) and a user with unconfirmed eligibility still goes to `/onboarding/eligibility` (N-01).

**For Dave, hosted project only (never applied by the agent, N-23):**
- Add `https://<production-host>/auth/callback` to the Auth redirect URLs. The reset email redirects there.
- Local `supabase/config.jsonc` has `minimum_password_length` 6, while the app validators require 8. Set the hosted value to 8 so the server enforces the same rule.

---

## Open

### DESIGN.md §8 spacing vs DS-04

```
Blocked on: DESIGN.md §8 extends Tailwind theme.spacing with named tokens (compact, tight, …); DS-04 allows only the default 4 px scale
I read: DESIGN.md §8; DS-04; L-20
Options: A) Follow DS-04 and use default Tailwind spacing classes only B) Extend spacing as DESIGN.md §8 shows
Recommend: A — design-system-rule Laws win over DESIGN.md handoff snippets when they conflict; AGENTS.md says stop and ask
Meanwhile: Building UI with default spacing (p-4, gap-4, etc.); not extending theme.spacing
```

### Missing icon set

```
Blocked on: DS-S02 requires one approved icon set; DESIGN.md names none
I read: DS-S02; DESIGN.md; UP-07
Options: A) Pick Lucide (MIT, tree-shakeable) B) Pick Heroicons C) Inline SVG only until Dave names a set
Recommend: C for Phase 1 — no new runtime dependency without approval (L-04); initials avatars need no icons
Meanwhile: No icon package installed; text labels and initials only
```

### Input component puts the error text inside its label

```
Blocked on: Nothing blocking. src/components/ui/input.tsx renders the error span inside the <label>, so a field with an error is announced as "<label><error>"
I read: C-11, DS-10, DS-14
Options: A) Move the error span outside the label and keep aria-describedby B) Leave as is
Recommend: A — a cleaner accessible name; small change to a shared component used by every form
Meanwhile: Left unchanged; out of scope for the login/signup pass
```
