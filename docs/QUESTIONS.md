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

### Password rules, trimming and the checklist (decided by Dave in chat, 2026-12-01)

```
Decided by Dave in chat. Not to be reopened.
```

- The sign-up checklist shows every unmet rule, in a fixed order (lowercase, uppercase, number, special character, length last), one per line. Each rule disappears the moment it is met, and the whole block disappears when all are met.
- Passwords are trimmed with the same helper as every other field (`src/lib/text/trim-field.ts`), at three points: on blur, in the validator and in the value sent to Supabase. Trade-off, accepted: standard advice is not to alter a password. It is safe here only because sign-up, sign-in and set-new-password all use that one helper, so they always agree. A password with leading or trailing spaces set before this change would no longer sign in. Reversing is a one-line change at the password call sites.
- "Special character" means any ASCII punctuation (`!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~`), the set Supabase's `lower_upper_letters_digits_symbols` accepts. A space is not one. Sign-in only requires a non-empty password so older accounts still reach Supabase.

### Password-handling audit (R-04, SEC-07, SEC-16), local stack only, 2026-12-01

```
Result: the app never stores, hashes, logs or puts a password in a URL.
```

- **Schema:** no column in `public` looks like `password`, `passwd` or `pwd`. `supabase/tests/database/no_password_columns.test.sql` fails if one appears (run: `supabase test db`, all 32 tests pass; checked it detects a rolled-back `password_hint` column).
- **Hash:** Supabase Auth owns `auth.users.encrypted_password`. Measured over all 21 local users: prefix `$2a$10$`, length 60, which is bcrypt with cost factor 10. Salting: two users with the same password have different hashes and different 22-character salt segments. Supabase documents bcrypt but no setting for the cost, so this is a measurement.
- **Logs:** no logging calls in `src/`, none in `next.config.ts` or `src/proxy.ts`, and `supabase/functions` does not exist yet. After a real sign-up, sign-in, reset and set-password with random throwaway passwords, the passwords were found 0 times in all 12 local Supabase containers, the Next dev log and the production server output. The reset token appeared once, in the Kong API gateway's access log (Supabase's own component, the request line when the email link is opened); the app's logs held 0.
- **URLs:** across 198 requests, 22 redirects, 17 navigations and 7 referrers, the email and password appeared 0 times. With JavaScript disabled: sign-up cannot be submitted (the button is disabled), sign-in and forgot-password POST to the same page and show it again with no query string, and set-password renders no form.
- **Sent values:** captured auth request bodies show the email and the password trimmed.

**For Dave, hosted project only (never applied by the agent, N-23):** set minimum password length to 8 and password requirements to `lower_upper_letters_digits_symbols` (same as local `supabase/config.jsonc`), and add `https://<production-host>/auth/callback` to the redirect URLs.

### Eligibility as a blocking modal (R-08, decided by Dave in chat, 2026-12-01)

```
Decided by Dave in chat. Not to be reopened.
```

Dave: "The eligibility page should be attached to the create account page and not having its own page, it should be a pop up modal in whatever screen." He chose: the modal appears on the first screen after sign-in for anyone who has not confirmed (email sign-ups, Google, password resets), and it is server-blocked. The sign-up form has no eligibility step.

**How it works.** `src/proxy.ts` rewrites a signed-in, unconfirmed user's request for any gated route to `/onboarding/eligibility`; the browser URL stays as asked, and only the modal over a plain backdrop is rendered, so none of the real screen's HTML or RSC payload is sent. A direct visit to `/onboarding/eligibility` redirects to `/`. Exempt routes: `/signup`, `/login`, `/guidelines`, `/auth/callback`. No database change.

**Evidence (local stack, a new user per run, both `localhost:3000` and `127.0.0.1:3000`).**
- Unconfirmed user on `/profile/<id>`, `/profile/edit`, `/` and an unbuilt route (`/requests`): URL unchanged, modal open, and distinctive profile text (name, bio, school) absent from the DOM and from the raw HTML fetched with the user's cookies and no JavaScript (0 leaks). Dev: an `RSC: 1` fetch of the gated routes returns the identical gate payload (no page component or profile text), while a confirmed user's is larger and names the page. Production: Next's own server insists on a computed `_rsc` hash, so a hand-made `RSC: 1` fetch cannot be used; instead a real client-side navigation to `/profile/edit` received a 76-byte RSC response naming no page component, the DOM showed the modal and none of the real page's text. A confirmed user gets the real page, and a 404 on `/requests`.
- **Found by the production run:** `next start` runs the proxy again on the rewrite target (the dev server does not), which turned the "direct visit to `/onboarding/eligibility` goes home" rule into a redirect loop (`ERR_TOO_MANY_REDIRECTS`). The proxy now marks its own rewrite with an internal request header and lets a marked request through on that path. A forged header reaches only the modal-only page, which holds none of a gated screen's content.
- Escape (x3), backdrop clicks and Tab never get past the dialog; focus starts on the first checkbox; one box ticked shows an inline error and writes nothing; both ticked then Continue shows the real page at the same URL and a reload stays there.
- After confirming, `age_eligibility_confirmed` is true and `policy_accepted_at` is set (set by the `now()` trigger, no client value). `supabase test db`: 32 of 32 pass, including `client cannot update policy_accepted_at`.
- Direct `/onboarding/eligibility`: signed out, unconfirmed and confirmed all end at `/` (landing, modal, profile) with no loop. Exempt routes never show the modal to an unconfirmed user.
- 20 consecutive navigations never signed the user out. A request with an expired access token gets the gate and a refreshed auth cookie on the rewrite response. Before this change every redirect in the proxy dropped those cookies; now redirects and the rewrite all carry them.
- A new email sign-up and its confirmation link, then the first screen, shows the modal. A password reset for an unconfirmed user ends with the modal open at `/`.
- Not run: Google sign-in (needs real Google credentials), so the Google path is unverified.

**Resolved (2026-12-01) — "at onboarding" wording:** Dave approved "when you first sign in" across `landing-audience.tsx`, `guidelines-content.tsx`, and `eligibility-modal.tsx` (commit `249845a`). Remaining notes: before the page hydrates, a user sees only the plain backdrop for a moment, and without JavaScript the modal never opens (the server still withholds the real screen). The modal's Tab order wraps through the browser's own controls and back; it never reaches the page behind.

---

## Answered (2026-12-04)

### Immediate slot refresh when weekly hours are saved

```
Blocked on: PRD §7 materializes slots with a nightly job and does not say whether saving hours rebuilds them immediately, or through which function
I read: PRD §7; L-14; R-03; SEC-09
Options: A) Rebuild that tutor's future unbooked slots on save, through a new public.save_availability function B) Wait for the nightly job only
Recommend: A — the editor would otherwise keep yesterday's open slots until the next night
Meanwhile: Nightly materialize-availability still runs for every tutor
```

**Answer (behavior):** Dave approved immediate refresh on 2026-12-04. Saving weekly hours rebuilds that tutor's future unbooked slots at once. The nightly job still runs.

**Awaiting confirmation (mechanism):** `public.save_availability(p_timezone text, p_ranges jsonb)` is the function that does the rebuild. It is a new public RPC beyond the locked L-14 list. Dave approved the behavior; this function is the mechanism awaiting confirmation. It is not a second auth mode on the Edge Function (SEC-09). The Edge Function still checks only `x-cron-secret`.

### Slot length for materialized availability

```
Decided by Dave (2026-12-04). Not to be reopened.
```

**Answer:** Slots are 60 minutes long. Each weekly range is split into 60-minute slots, and a leftover under 60 minutes is dropped. Implemented in `20261204110701_create_availability_materialization.sql`.

### 2D-2 slot booking and request expiry (D1 to D5)

```
Decided by Dave's reviewer (2026-12-04). Dave can veto.
I read: PRD §3, §7; R-01, R-02, R-03; L-14
```

- **D1.** The picker is a calendar plus a time list. The reader chooses a day, then a time, then confirms. Days with no open slot are disabled. It uses `react-day-picker`, styled with tokens only.
- **D2.** Booking is one confirm step with no modal: a line naming the time and a "Book this time" button, which is the only way to book.
- **D3.** After booking, `/requests/[id]/book` shows a booked panel with the day and time in the requester's time zone and a link back to the request. `/bookings/[id]` stays in Phase 3.
- **D4.** No cancel button and no tutor notification in 2D-2. The cancel button belongs to `/bookings/[id]` (R-02). The notification is an open question below.
- **D5.** Expiry is the database function `public.expire_open_requests()`, executable by `service_role` only, with the `expire-requests` Edge Function as a thin caller. It is an addition to the L-14 list, like `materialize_availability_slots`.

### 2D-3 slot booking gaps and schedules (D1 to D3)

```
Decided by Dave's reviewer (2026-12-04). Dave can veto.
I read: PRD §3, §7, §12; R-01, R-03; N-08; O-01
```

- **D1.** `book_slot` and the requester's slot read refuse a blocked pair, in either direction, and a suspended tutor. Both refusals raise `not_allowed`.
- **D2.** `materialize-availability` runs at `0 3 * * *` and `expire-requests` at `30 3 * * *`, both UTC.
- **D3.** `sweep-no-shows` is Phase 4. It is neither scheduled nor built.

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

**Resolved (2026-12-01):** A. `Input` and `Textarea` now wrap only the label text; the error and any adornment sit outside it, linked by `aria-describedby`.

### Remaining red error text fails AA

```
Blocked on: Nothing blocking. text-error (#EF4444) on the page surface measures 3.60:1; AA needs 4.5:1 for 14px text. The shared Input/Textarea and the four auth forms now use error-on-container (14.9:1). Still on text-error: eligibility-form, eligibility-screen, profile-edit-form, subject-editor, checkbox.
I read: DS-07, DS-06
Options: A) Switch those to error-on-container too B) Define a darker text-red token
Recommend: A — one token swap, no design change
Meanwhile: Left as is; outside this pass
```

**Resolved (2026-12-01):** A. The last four uses (`checkbox.tsx`, `profile-edit-form.tsx`, `subject-editor.tsx` x2) now use `error-on-container` (14.9:1 on the page surface, 14.5:1 on surface-container-low). The eligibility screen and modal already did. None of them sat on a coral or red fill, so the L-21 dark-text rule did not apply.

### Dev server does not hydrate at 127.0.0.1

```
Blocked on: Nothing blocking. With `next dev`, the page at http://127.0.0.1:3000 never hydrates (no React on the inputs) and its HMR WebSocket is refused; http://localhost:3000 works. Next 16 blocks dev resources from origins not in allowedDevOrigins.
I read: next.config.ts, SEC-13
Options: A) Add allowedDevOrigins: ['127.0.0.1'] to next.config.ts (dev only) B) Always use localhost:3000 for interactive checks
Recommend: B for now; A if you want 127.0.0.1 to work (next.config.ts is security-sensitive, so your call)
Meanwhile: Interactive checks ran on localhost:3000 and on a production build at 127.0.0.1:3100
```

**Resolved (2026-12-01):** A. `allowedDevOrigins: ['127.0.0.1']` added to `next.config.ts` (Next 16.4.6 types it as `string[]`; `block-cross-site-dev.js` otherwise answers 403 to `/_next` resources from any host but `localhost`). Dev server only, no change to the CSP or headers. Reason: earlier guidance to open `http://127.0.0.1:3000` was wrong for `next dev`, so those pages never hydrated (no eye icon, no live checklist, no disabled-state logic). Both addresses now hydrate.

### Signed-in app shell (parked until Phase 2)

```
Blocked on: Nothing is blocked. This is a proposal for a signed-in app shell, parked until Phase 2.
I read: U-02 (no scope beyond the PRD), PRD §5 (`/requests`), Routes list in AGENTS.md section 4, L-23.
Proposal: One shared signed-in app shell. Desktop: a left sidebar with the BrandLogo and account block at the top, then nav links, then the notification bell. Mobile: a compact top bar. Nav targets are existing routes only: `/requests`, `/availability`, `/notifications`, own `/profile/[userId]`. It adds no new page route.
Reference (layout and flow only, tokens win): Linktree editor sidebar, https://mobbin.com/screens/c7221385-7841-43ab-b619-a6a2bd3cbe92 . Also noted: Flodesk top-left wordmark, https://mobbin.com/screens/b089f7fe-8329-40f2-882d-42b8985de553 .
Why it matters:
- There is no home screen in the PRD. `/` redirects to the own profile today. The natural home is `/requests` (§5), which Phase 2 builds.
- The shell is where the BrandLogo would sit on signed-in screens, so `/profile/[userId]`, `/profile/edit` and `/guidelines` stay without a logo until Dave decides. Do not add a stopgap logo.
- `/guidelines` has a stopgap Back link for signed-in users; the shell would replace that too.
Options: A) Build the shell at the start of Phase 2, before `/requests`. B) Add it later, after the core loop works, and give each screen its own header meanwhile.
Recommend: A — every Phase 2 screen needs navigation to be reachable.
Meanwhile: Nothing changes in code.
```

**Resolved (2026-12-07): A (Dave).** Built on `phase-3/app-shell`, after 3A and 3B, because `/requests` gave no way to reach your own profile, so nobody could sign out or edit their profile from it. The choices this entry did not settle are listed below as "App shell:" entries.

### Phase 2A schema details: `notifications.created_at` and `availability_templates.id`

```
Blocked on: PRD §15 lists `notifications (id, user_id, type, payload, read_at)` without `created_at`, and PRD §7 lists `availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)` without naming a primary key column.
I read: PRD §7, §15; AGENTS.md L-10; database-schema.md DB-16, DB-17.
Options: A) Keep `id uuid primary key default gen_random_uuid()` on `availability_templates` (per DB-16) and add `created_at timestamptz not null default now()` to `notifications` for chronological ordering in `/notifications`. B) Omit `notifications.created_at` strictly per PRD §15 until Phase 4.
Recommend: A — `/availability` needs row IDs to edit/delete templates, and `/notifications` will need `created_at` to sort newest-first.
Meanwhile: Created `availability_templates` with `id uuid primary key default gen_random_uuid()` (DB-16) and `notifications` with only the 5 PRD §15 columns (`id, user_id, type, payload, read_at`) so no unlisted column is added without approval (L-10).
```

**Resolved (2026-12-03): A.** Added `notifications.created_at timestamptz not null default now()` in `20261203074600_add_notifications_created_at.sql` (Dave approved under L-10); `availability_templates.id` kept.

### Phase 2A §5 browse: suspended requester's open requests

```
Blocked on: PRD §5 hides blocked requesters' open requests (both directions) but is silent on whether open requests posted by a now-suspended user should also be hidden from `/requests`.
I read: PRD §5, §12; AGENTS.md N-05, N-08.
Options: A) Hide open requests whose `requester_id` has `is_suspended = true` in the `requests` SELECT policy. B) Leave them visible until expired or cancelled.
Recommend: A — hiding them prevents tutors from trying to claim requests from suspended users.
Meanwhile: Implemented the `requests` SELECT policy with the PRD §5 block filter only (matching `db-add-table` skeleton); waiting on Dave before adding a suspended-requester filter.
```

**Resolved (2026-12-03): A.** Updated `requests_select_own_or_open` via `is_profile_active(requester_id)` in `20261203074700_hide_suspended_requesters_in_browse.sql`, and added the matching `claim_request` guard raising `not_found` for a suspended requester in `20261203074701_guard_claim_request_expired_and_suspended.sql`.

### Phase 2A `claim_request`: claiming an `open` request past `expires_at`

```
Blocked on: PRD §6 checks `status = 'open'` in `claim_request`, while `expire-requests` runs daily (§3), leaving a window where `expires_at < now()` on an `open` row.
I read: PRD §3, §6; AGENTS.md N-07, DB-11.
Options: A) Reject with `'expired'` in `claim_request` when `expires_at < now()`. B) Rely strictly on `status = 'open'` and let the daily `expire-requests` job flip expired rows.
Recommend: A — prevents tutors from claiming stale requests that expired hours earlier.
Meanwhile: Implemented `claim_request` strictly per PRD §6 / N-07 (`WHERE id = $1 AND status = 'open' RETURNING id`), waiting on Dave to approve adding the `expires_at` guard.
```

**Resolved (2026-12-03): A.** Added `and r.expires_at > now()` to the atomic `UPDATE` in `claim_request` (`20261203074701_guard_claim_request_expired_and_suspended.sql`), raising `expired` when an open row is past `expires_at`.

### Phase 2A `book_slot`: re-booking after a `cancelled` booking

```
Blocked on: Confirming that `book_slot` must reject a `cancelled` booking (no re-booking on a cancelled booking).
I read: AGENTS.md R-01, R-02; database-schema.md DB-11.
Options: A) Keep `cancelled` final — `book_slot` accepts only `status = 'confirmed'` with NULL times, and the requester reposts a new request (R-02). B) Allow re-booking a cancelled booking.
Recommend: A — directly matches R-02 ("The request stays claimed as history. The requester reposts a new request.") and DB-11.
Meanwhile: Implemented `book_slot` requiring `status = 'confirmed'` and both scheduled times NULL.
```

**Resolved (2026-12-03): A.** Already enforced in `book_slot` (`status = 'confirmed'` and NULL scheduled times) and covered by `r02_no_rebook_cancelled` in `book_slot_and_cancel.test.sql`.

### Phase 2B §5 browse: hiding own requests in `/requests`

```
Blocked on: Nothing blocking 2A (to be decided in 2B). Own requests are hidden from `/requests` only by the browse query (`.neq('requester_id', viewerId)`), because RLS lets requesters read their own rows. N-08 allows "in the query", but a client could omit it.
I read: PRD §5; AGENTS.md N-08, U-02.
Options: A) Keep the query filter and add a test and a shared query function so it cannot be forgotten. B) Add a database view or function for browse.
Recommend: A — stays inside the PRD schema (L-10) and matches N-08 ("in the query, RLS or trigger").
Meanwhile: Nothing built now; waiting for Phase 2B.
```

### Phase 2C `claim_request`: map `blocked` error to generic copy

```
Blocked on: Nothing blocking 2A (to be decided in 2C). `claim_request` raises `blocked` per N-07, which reaches the caller as an error code.
I read: PRD §6; AGENTS.md N-07, N-08; security.md SEC-06; design-system-rule.md DS-14.
Options: A) Map `blocked` in the 2C UI error mapper to a generic "This request is not available." message so a tutor does not learn they were blocked. B) Show a block-specific error message.
Recommend: A — preserves block privacy while keeping the distinct `blocked` error code in Postgres for pgTAP tests and server logs.
Meanwhile: Nothing built now; waiting for Phase 2C.
```

**Resolved (2026-12-04): A.** `toClaimRequestError` in `src/features/requests/error-messages.ts` maps `blocked`, `not_found`, `own_request`, and `not_allowed` to one generic `"This request isn't available."` message.

### Phase 2B-1 matching notifications: database function instead of Edge Function (L-14)

```
Decided by Dave (via reviewer, 2026-12-03). Not to be reopened.
```

**Resolved (2026-12-03):** Matching notifications run in Postgres via `private.notify_matching_tutors(p_request_id)` inside the same transaction as `create_request` (PRD §4 allows a trigger or Edge Function; no `pg_net` needed; testable with pgTAP). Replaces the `notify-matching-tutors` Edge Function from L-14. Implemented in `20261203110501_create_notify_matching_tutors.sql`.

### Phase 2B-1 request creation: single `create_request` database function (L-14)

```
Decided by Dave (via reviewer, 2026-12-03). Not to be reopened.
```

**Resolved (2026-12-03):** Dave approved adding `public.create_request(description, preferred_times, subject_ids)` so `requests`, `request_subjects`, and matching notifications run in one transaction, with direct client INSERT revoked on `requests` and `request_subjects`. Implemented in `20261203110500_create_request_function.sql` (Dave updates `AGENTS.md` L-14 himself per U-04 / GIT-07).

### Phase 2B-1 `create_request` numeric validation bounds

```
Blocked on: Nothing blocking. The numeric bounds in `create_request` (description 10–500 chars after trim, 1–5 distinct subjects, 0–3 preferred time ranges) were set by Dave's reviewer, not by the PRD.
I read: PRD §3; AGENTS.md U-02, U-05, L-12.
Options: A) Keep these bounds (all defined as constants at the top of `create_request`) and adjust later with a new migration if needed. B) Change any bound now with a follow-up migration.
Recommend: A — bounds are isolated in one `declare` block so a future migration can tune them cleanly without touching callers.
Meanwhile: Implemented with 10–500 chars, 1–5 subjects, and 0–3 time ranges in `20261203110500_create_request_function.sql`.
```

### Phase 2B-2 post-submit state on `/requests/new` before `/requests/[id]` exists

```
Blocked on: Nothing blocking. After posting a request in 2B-2, a requester has no detail screen to view their request until `/requests/[id]` is built in 2C.
I read: PRD §3, §6; AGENTS.md P-01, U-02, U-05.
Options: A) Show an inline confirmation/success state on `/requests/new` in 2B-2 (with options to post another or browse `/requests`), then wire linking to `/requests/[id]` in 2C. B) Redirect to `/requests` immediately after posting.
Recommend: A — avoids linking to a route that does not exist yet while giving clear confirmation that the request was posted.
Meanwhile: Nothing built yet; applies to 2B-2 UI.
```

**Resolved (2026-12-04): A.** `RequestPostedPanel` now includes a `"View your request"` link to `/requests/[id]` using the id returned by `create_request` (Dave's decision 1, 2026-12-04).


### Phase 2B-2 signed-in `/` redirect requires editing `src/proxy.ts`

```
Blocked on: Changing signed-in `/` from `/profile/[userId]` to `/requests` requires editing `src/proxy.ts` (line 95), because `src/app/page.tsx` delegates all signed-in redirects to `src/proxy.ts`. Per the 2B-2 brief, `src/proxy.ts` must not be edited without Dave's explicit approval.
I read: AGENTS.md N-01, R-04, R-07, R-08, U-01, U-05; `src/app/page.tsx`; `src/proxy.ts`.
Options: A) Approve a 1-line change in `src/proxy.ts` changing `url.pathname = \`/profile/${user.id}\`` to `url.pathname = '/requests'` (keeping the eligibility gate, exempt routes, and signed-out landing page untouched). B) Keep signed-in `/` redirecting to `/profile/[userId]` until the signed-in app shell lands.
Recommend: A — `/requests` is now built and is the natural home screen for signed-in users.
Meanwhile: Left `src/proxy.ts` untouched; signed-in `/` still redirects to `/profile/[userId]` and signed-out `/` still shows the landing page.
```

**Resolved (2026-12-04): A.** Changed the signed-in `/` redirect line in `src/proxy.ts` (line 96) from `/profile/${user.id}` to `/requests`.

### Phase 2B-2 viewing and cancelling own open requests before 2C

```
Blocked on: Nothing blocking 2B-2. `/requests` hides the viewer's own open requests (PRD §5, N-08) and `/requests/[id]` (with request cancel) arrives in 2C, so a requester who hits the 5-open-request cap has no UI screen yet to view or cancel their own open requests.
I read: PRD §3, §5, §6; AGENTS.md P-01, N-08, N-13, R-02, U-02, U-05.
Options: A) Wait for 2C and add a "My requests" section or tab (or link on `/profile/[userId]`) alongside `/requests/[id]` cancel. B) Keep own requests accessible only via `/requests/[id]` links in 2C without a separate list.
Recommend: A — gives requesters a clear way to manage and cancel their own open requests when they reach the 5-request cap.
Meanwhile: `/requests/new` shows the live cap message when 5 open requests exist and does not build ahead (P-01).
```

**Resolved (2026-12-04): A.** Added a `"Your requests"` section above the open list on `/requests` showing the viewer's own `open` and `claimed` requests (limit 10, newest first, empty state renders nothing) linking to `/requests/[id]` (Dave's decision 1, 2026-12-04).

### Phase 2B-2 "post as flexible" affordance on `/requests/new`

```
Blocked on: Nothing blocking 2B-2. Preferred times are optional (0–3 ranges) on `/requests/new` and the helper text says "Optional. Leave empty if your schedule is flexible, or add up to 3 time windows.", but there is no explicit "I'm flexible" toggle or chip.
I read: PRD §3; AGENTS.md U-02, U-05.
Options: A) Keep the current optional picker with helper text (zero extra controls, clean flow). B) Add an explicit "Flexible / Specific times" segmented choice or checkbox that collapses the picker when flexible.
Recommend: A — leaving the list empty is already zero-friction and matches the PRD's optional preferred times without adding state.
Meanwhile: Implemented option A on `/requests/new`.
```


### Phase 2C booking and slot-selection links deferred (P-01, R-01)

```
Decided by Dave (2026-12-04). Not to be reopened.
```

**Resolved (2026-12-04):** Claiming on `/requests/[id]` creates the `bookings` row (`status = 'confirmed'`, NULL scheduled times), while `/requests/[id]/book` arrives in 2D and `/bookings/[id]` (with chat and booking cancel) arrives in Phase 3. `/requests/[id]` shows plain next-step text with no links to unbuilt routes.

### Phase 2C requester name or profile link on `/requests/[id]`

```
Blocked on: Nothing blocking 2C. PRD §5 and §6 list subject tags, description, and requester `avg_rating`, without naming the requester or linking to `/profile/[userId]`.
I read: PRD §2, §5, §6; AGENTS.md U-02, U-05.
Options: A) Keep `/requests/[id]` anonymous until a booking exists (show rating only, reveal names on `/bookings/[id]` in Phase 3). B) Show the requester's `full_name` linking to `/profile/[userId]` on `/requests/[id]`.
Recommend: A — keeps open requests focused on the academic topic and rating while preserving requester privacy before a match.
Meanwhile: Built `/requests/[id]` without the requester's name or profile link.
```

### Phase 2C claimed-by-another-tutor requests show `"This request isn't available."`

```
Blocked on: Nothing blocking 2C. Once Tutor T claims a request, RLS hides that `claimed` row from non-participant Tutor T2 on a fresh load, so `/requests/[id]` renders `"This request isn't available."` identically to blocked, suspended, expired, or missing requests.
I read: PRD §5, §6; AGENTS.md N-07, N-08, U-02, U-05; security.md SEC-06.
Options: A) Keep one identical `"This request isn't available."` screen on fresh loads for all non-visible rows (while a stale-page race click still shows `"Someone else claimed this request first."`). B) Expose a separate public status read for claimed requests.
Recommend: A — avoids widening RLS or leaking whether a hidden request was claimed versus blocked or suspended.
Meanwhile: Implemented option A through existing RLS and `getRequestDetail`.
```

### Phase 2C `"Your requests"` history scope on `/requests`

```
Blocked on: Nothing blocking 2C. `"Your requests"` on `/requests` currently queries the viewer's newest 10 `open` and `claimed` requests, omitting `cancelled` and `expired` rows so the active browse page stays compact.
I read: PRD §3, §5; AGENTS.md R-02, U-02, U-05.
Options: A) Keep `"Your requests"` scoped to active (`open` and `claimed`, limit 10) requests. B) Add a toggle or pagination later to view past `cancelled` and `expired` requests.
Recommend: A — keeps `/requests` focused on active requests while direct links to `/requests/[id]` still show `cancelled` and `expired` states.
Meanwhile: Implemented option A (`status in ('open', 'claimed')`, limit 10).
```

### 2D-1: a direct insert with a bad time zone stops materialization for every tutor

```
Blocked on: `authenticated` may INSERT and UPDATE its own `availability_templates` rows directly, and the table only checks the length of `timezone`. One row with `Mars/Olympus` makes `materialize_availability_slots()` raise `time zone "Mars/Olympus" not recognized`, so the nightly job adds no slots for anyone (reproduced locally on 2026-12-04, rolled back). The same path skips the `save_availability` range bounds.
I read: PRD §7; DB-05, DB-17; SEC-12; B-02; L-12
Options: A) New migration with a BEFORE INSERT OR UPDATE trigger on `availability_templates` that rejects a time zone missing from `pg_timezone_names`, and make `private.materialize_slots` skip any bad row already stored; DB-05 direct writes stay B) New migration that revokes direct INSERT, UPDATE and DELETE so `save_availability` is the only write path; needs DB-05 changed first
Recommend: A — closes the failure without changing DB-05. The range bounds on direct writes would still need a decision.
Meanwhile: No code or migration changed. Recommend holding the hosted apply and deploy of 2D-1 until this is decided.
```

**Resolved (2026-12-04): A, widened (Dave).** `20261204132251_harden_availability_templates.sql` adds CHECK constraints (at least 60 minutes, whole 15-minute marks, end before 24:00) and a BEFORE INSERT OR UPDATE trigger (known time zone, at most 3 ranges a day and 21 a tutor, no overlap or touch), and makes `private.materialize_slots` skip a stored row with an unknown time zone. Option B, revoking the client write grants, was rejected because DB-05 and DB-06 say tutors write and delete their own templates directly. Making `save_availability` the only write path would be a separate rule change and task. Proved by `availability_templates_hardening.test.sql`.

### 2D-1: keyboard and screen-reader gaps on `/availability`

```
Blocked on: Nothing blocking 2D-1. (1) After Enter on "Remove" and after Enter on "Save availability", focus falls to the page body. (2) With two or more ranges on one day, the time fields share a name (two "Tuesday start", two "Tuesday end"), while the Remove buttons are numbered.
I read: PRD §7; C-11
Options: A) Move focus to "Add hours" after a removal, keep it on Save after saving, and number the time-field names when a day has more than one range B) Leave as is until Phase 5 QA
Recommend: A — small change, and both affect people who do not use a pointer.
Meanwhile: No change; tab order matches visual order and every control has a name.
```

**Resolved (2026-12-04): A.** Fixed in commit `16a2ef7`: focus stays on "Save availability" through a save, moves to the first invalid field when validation fails, moves to "Add hours" or the day's switch after a removal, and each time field has its own name when a day has two or more ranges.

### 2D-1: nightly schedule for `materialize-availability` is task 2D-3

```
Not a gap. The `pg_cron` schedule is task 2D-3, not part of 2D-1.
I read: PRD §7; R-03; O-01
```

**Answered (2026-12-04):** Dave answered O-01: `pg_cron` and `pg_net` are enabled on the hosted PeerConnect Free project (Database, Extensions). Until 2D-3 adds the schedule, slots refresh when a tutor saves, and the nightly run needs a manual invoke. Dave updates the O-01 line in `AGENTS.md` himself.

### 2D-1b: focus is still lost after a third range and after the time-zone button

```
Blocked on: Nothing blocking 2D-1b. Seen in its keyboard trace (2026-12-04): (1) Enter on "Add hours" for a third range removes that button, and focus falls to the page body. (2) Enter on "Use <time zone> instead" removes the notice, and focus falls to the page body.
I read: PRD §7; C-11; U-02
Options: A) Move focus to the new range's start field after a third add, and to "Save availability" after the time-zone button B) Leave both until Phase 5 QA
Recommend: A — small change, same kind of gap as the two just fixed.
Meanwhile: No change; both are outside the two gaps 2D-1b named.
```

**Resolved (2026-12-04):** Fixed in 2D-2 (commit `d4220c2`). After "Add hours", focus moves to the new range's start field. After the time-zone button, focus moves to the "Times are in" line.


### 2D-2: the tutor is not told when a time is booked

```
Blocked on: Nothing blocking 2D-2. `book_slot` writes the session time and creates no notification, and PRD §15 lists no trigger event for a booked time.
I read: PRD §7, §15; R-01; R-02; L-10; DB-17
Options: A) Notify the tutor when the time is booked. It needs a new notification type, so a migration that changes the `notifications.type` CHECK, and Dave's approval B) Send nothing; the tutor sees the time on `/bookings/[id]` from Phase 3
Recommend: A — the tutor has to learn the time to attend, and nothing tells them today.
Meanwhile: Nothing built.
```

**Still open (2026-12-04, 2D-3):** no decision yet. Nothing was built.

**Resolved (2026-12-06): A (Dave).** New notification type `booking_scheduled`. `book_slot` writes one row for the tutor, with the booking id only, in the same transaction (`20261207093424_add_booking_scheduled_notification_type.sql`, `20261207093425_notify_tutor_when_slot_booked.sql`). Proved by `booking_screen_support.test.sql`. PRD §15 and the type list in DB-17 do not name it yet (not edited, GIT-07).

### 2D-2: `book_slot` does not check blocks or the tutor's suspension

```
Blocked on: Nothing blocking 2D-2. `book_slot` checks that the caller is eligible and is the requester. It does not check for a `blocks` row between the two people, or that the tutor is not suspended. Both can change after the claim.
I read: PRD §7, §12; N-05, N-07, N-08; DB-11
Options: A) New migration so `book_slot` refuses a blocked pair or a suspended tutor, and the slot read does the same B) Leave it to Phase 4, when the block and report screens arrive
Recommend: A — a suspension is meant to take effect at once, and Dave can already suspend a user in the table editor.
Meanwhile: No change; `book_slot` and the slot policies are as they were.
```

**Resolved (2026-12-04): A (2D-3, D1).** `20261204200541_refuse_blocked_or_suspended_slot_booking.sql`, proved by `book_slot_blocks_and_suspension.test.sql`.

### 2D-2: the tutor's panel still says a time is coming after it is booked

```
Blocked on: Nothing blocking 2D-2. On `/requests/[id]`, the claiming tutor reads "You claimed this request. The requester will pick a time next." even after the requester has booked.
I read: PRD §6, §7; R-01
Options: A) Show the session time on the tutor's panel too B) Leave it until `/bookings/[id]` exists in Phase 3
Recommend: A — the sentence becomes wrong once a time is set.
Meanwhile: No change; 2D-2 asked for no other change on that screen.
```

**Resolved (2026-12-04): A (2D-3).** The claiming tutor reads the same session line as the requester, or that the booking was cancelled (commit `2045d57`).

### 2D-3: a missing `project_url` writes part of the cron secret to the logs

```
Blocked on: Nothing blocking 2D-3. If the Vault secret `project_url` is missing or misnamed while `cron_secret` exists, the scheduled job fails with a Postgres error whose detail echoes the request headers. The first characters of the cron secret (nine in the local run, with the fake value) are then stored in `cron.job_run_details.return_message` and written to the database log. With `cron_secret` missing instead, the function just answers 403.
I read: PRD §3, §7; R-03; SEC-05, SEC-07; edge-function-job skill, skeleton 4
Options: A) A new migration reschedules both jobs so each checks that both Vault values exist and raises a fixed error naming the missing one B) Keep the skill's shape, create `project_url` first, and change the secret if such an error ever appears
Recommend: A — it removes the leak instead of relying on the order of two manual steps. It departs from the skill's exact shape, so it needs approval.
Meanwhile: Kept the skill's shape. The hosted steps create `project_url` first.
```

**Resolved (2026-12-04, reviewer, 2D-3b):** A, as one function. `20261204204042_call_edge_functions_from_one_checked_function.sql` adds `private.invoke_edge_function`, which checks both Vault values and raises only fixed messages, and both jobs now call it. Proved by `cron_schedules.test.sql` and a scheduler run with `project_url` missing: the run details read `cron_not_configured` and the database log held no part of the secret.

Left for Dave: skeleton 4 of `.agents/skills/edge-function-job/SKILL.md` still shows the inline form that leaked (not edited, GIT-07). Separately, a `vault.create_secret` statement typed by hand that fails is written to the database log with its value (seen locally with a throwaway value).

### 2D-3: the local env file and the seed hold different cron secrets

```
Blocked on: Nothing blocking 2D-3. A scheduled call on the local stack gets 403 when the functions are served with `supabase/.env.local`, because its `CRON_SECRET` is not the fake value that `supabase/seed.sql` stores in Vault (seen 2026-12-04; the file was not read).
I read: SEC-05, SEC-09; DB-S05; edge-function-job skill, skeleton 4
Options: A) Dave sets `CRON_SECRET` in `supabase/.env.local` to the seed's fake value B) Leave it, and local scheduled runs stay refused
Recommend: A — a one-line local change, and the env file is Dave's to edit.
Meanwhile: The 2D-3 local run used a temporary env file outside the repository.
```

**Still open (2026-12-04, 2D-3b):** Dave's own `supabase/.env.local` does not hold the seed's fake secret, so the local jobs get 403 if the functions are served with it. The file was not read or changed.

### 3A: the other person's time zone is not stored anywhere

```
Blocked on: PRD §7 shows the session time in both parties' local time, and only a tutor who saved hours has a stored zone (on `availability_templates`). A requester has none.
I read: PRD §7; L-10; N-20; SEC-16; DB-10
Options: A) One nullable column `profiles.timezone`, shown to the two participants of a booking only B) Show the viewer's own time and UTC for the other person
Recommend: A — it is what §7 asks for.
Meanwhile: Nothing; Dave decided before the work started.
```

**Resolved (2026-12-06): A (Dave).** `20261207093421_add_profiles_timezone.sql`. The zone is written from the browser on `/bookings/[id]` and `/requests/[id]/book`, and by `save_availability`; tutors who had saved hours were backfilled. The Guidelines page says it is stored (SEC-16). PRD §7, DB-05 and DB-10 do not name the column yet (not edited, GIT-07).

### 3A: confirm `get_booking_zones`

**Awaiting confirmation (mechanism):** `public.get_booking_zones(p_booking_id uuid)` returns `(user_id, timezone)` for the two participants of one booking, and only to one of them. It is a new public RPC beyond the locked L-14 list, and the only way a client can read a zone: `timezone` has no column SELECT grant. A stranger and a missing booking both get `not_allowed`. It restricts the caller only, so it still answers after the two block each other or the other person is suspended. If that should be refused, it is one more check in a new migration.

### 3A: recording the browser time zone fails silently, on purpose

The write of `profiles.timezone` from the browser is background bookkeeping the person did not ask for. If it fails, no message is shown and the screen works: the mutation holds the error, and the next screen that uses the hook tries again. The only effect is that the other participant reads "time zone not shared yet" with the time in UTC.

### 3A: there is no Zustand store for the once-per-session flag

```
Blocked on: Nothing blocking 3A. The task asked for a flag in the existing Zustand store. No store exists: `zustand` is not installed and there is no `src/stores/`. The task also said no new dependency.
I read: L-04; B-04; CS-01
Options: A) Keep the flag in memory in the hook's module, one per user id B) Install `zustand` and create the first store for this flag
Recommend: A — same lifetime as a store without persistence, and no new dependency.
Meanwhile: Built A.
```

### 3A: the closeout scan reports B-08 on every call to the shared client factory

```
Blocked on: Nothing blocking 3A. The scan in the task-closeout skill matches `createClient(`, which is also the name of the factory exported by `src/lib/supabase/`. Every query file that calls it is reported as FAIL.
I read: B-08; task-closeout skill, scan script
Options: A) Dave narrows the pattern to `createBrowserClient`, `createServerClient` and imports of `createClient` from `@supabase/*` B) Keep it and judge the lines by hand each time
Recommend: A — a FAIL that is always false teaches people to skip FAILs.
Meanwhile: Checked by hand on 2026-12-07: the changed files import `createClient` only from `@/lib/supabase/`, and no file outside that folder imports a Supabase client package's factory.
```

**Resolved (2026-12-07): A (Dave).** The scan now matches only `createBrowserClient`, `createServerClient` and imports of `@supabase/ssr` or `@supabase/supabase-js` outside `src/lib/supabase/`. Checked against `src`: no hits, where the old pattern reported 44 call sites. The commit example in the same skill is now a format block, not a runnable command.

### 3B: when should the `new_message` notice be sent and cleared?

```
Blocked on: Nothing blocking 3B. PRD §15 lists `new_message` notices and N-19 requires in-app delivery only, without specifying whether consecutive unread messages emit multiple rows or when opening the chat clears them.
I read: PRD §8, §15, N-19, DB-17
Options: A) Write at most one unread `new_message` row (payload `{booking_id}`) per recipient per booking until `read_at` is set, and mark it read silently when the recipient opens the booking screen or receives a message while on it B) Write one notification row per incoming message without coalescing
Recommend: A — prevents inbox flooding during back-and-forth chat and keeps notification payloads ID-only (DB-17).
```

**Resolved (2026-12-07): A (Dave).** `private.notify_new_message` takes a per-booking/recipient advisory lock and inserts `{booking_id}` only when no unread `new_message` notice exists for that booking; `markBookingMessagesRead` silently stamps `read_at` on both incoming `messages` rows and the matching `new_message` notification.

### 3B: message length cap for `messages.content`

```
Blocked on: Nothing blocking 3B; for reviewer sign-off. PRD §8 specifies text-only chat without stating a character bound.
I read: PRD §8, N-12
Options: A) Enforce 1 to 1,000 trimmed characters (preserving inner newlines) in the database CHECK constraint and client schema B) Leave length unbounded C) Restrict to 500 characters
Recommend: A — prevents multi-megabyte abuse while comfortably fitting typical multi-paragraph academic explanations.
Meanwhile: Built with A (1 to 1,000 trimmed characters) in `20261207120000_create_messages.sql` and `src/features/chat/schemas.ts`.
```

### 3B: initial chat history window size

```
Blocked on: Nothing blocking 3B; for reviewer sign-off.
I read: PRD §8, `src/features/chat/queries.ts`
Options: A) Fetch the latest 200 messages oldest-first with a subtle "Showing the latest 200 messages." banner when the cap is reached B) Load unbounded history or add full cursor pagination now
Recommend: A — single-session tutoring threads fit well under 200 messages while keeping payload and DOM memory bounded.
Meanwhile: Built with A (`CHAT_MESSAGE_LIMIT = 200`) in `src/features/chat/`.
```

### 3B: scope and serialization of the 20-messages-per-60-seconds rate limit

```
Blocked on: Nothing blocking 3B; for reviewer sign-off.
I read: PRD §8, N-12, DB-11, DB-12
Options: A) Count all messages on a `booking_id` within the trailing 60 seconds under a per-booking `pg_advisory_xact_lock`, rejecting the 21st with `rate_limited` B) Count per `(booking_id, sender_id)` without locking
Recommend: A — matches N-12 ("21st message inside any trailing 60 seconds on one `booking_id`") and prevents TOCTOU bursts under concurrent requests.
Meanwhile: Built with A in `private.messages_before_insert()` and proved under 25-parallel concurrency (`20` pass, `5` `rate_limited`).
```

### 3B: trigger-enforced rate limit vs. a separate Edge Function

```
Blocked on: Nothing blocking 3B; for reviewer sign-off.
I read: L-14, N-12, DB-12
Options: A) Enforce rate limiting and closed-chat checks in `private.messages_before_insert()` BEFORE INSERT trigger on `public.messages` B) Route all message sends through a separate `limit-chat-rate` Edge Function
Recommend: A — permitted explicitly by L-14 ("a database trigger is allowed"), eliminates an extra network hop, runs inside the insert transaction, and requires no new `public` RPCs or service-role code.
Meanwhile: Built with A in `private.messages_before_insert()`, keeping `helper_exposure.test.sql` unchanged and green.
```

### 3B: keep `supabase_realtime` scoped to `public.messages` only

```
Blocked on: Nothing blocking 3B; for reviewer sign-off.
I read: N-06, N-12, `booking-detail-view.tsx`
Options: A) Publish only `public.messages` to `supabase_realtime`, refreshing closed booking state via local cancel invalidation, focus/Reconnect refetch, and `chat_closed` send-error invalidation B) Publish `public.bookings` over Realtime as well
Recommend: A — keeps Realtime replication minimal (N-06) while enforcing closed-booking immutability cleanly in Postgres.
Meanwhile: Built with A (`alter publication supabase_realtime add table public.messages;`) and `ChatSendError.isClosed` invalidation.
```

### 3B follow-up: sign-out now removes the Realtime channels first (reviewer decision, Dave to confirm)

3B added `removeAllChannels()` to `src/features/auth/hooks/use-sign-out.ts`. The 3B prompt did not name that file and the 3B report did not list the change under Deviations. The reason: the booking chat opens a Realtime channel that would otherwise outlive the session. As first written, a failed removal also stopped the sign-out. That is fixed in `src/features/auth/end-session.ts`.

```
Blocked on: Nothing blocking; for reviewer sign-off.
I read: CS-01, C-06, PRD §8, N-06
Options: A) Remove every channel, then sign out; if the removal fails, sign out anyway and load /login as a full page, which closes the socket B) Take the channel removal out of sign-out and rely on the chat panel closing its own channel when it unmounts
Recommend: A — CS-01 asks for the channels to be removed before the redirect, and sign-out can no longer be blocked by it.
Meanwhile: Built with A, with four Node tests in `src/features/auth/end-session.test.ts`.
```

Seen while checking this, older than the change and not fixed: signing out from `/profile/[userId]` logs two 401 errors in the browser console. The query cache is cleared while the page is still mounted, so it asks for the profile and its subjects once more without a session, and the database refuses. Nothing is shown to the user. Fixing it is a separate small task.

### 3B corrections: what should Enter do in the chat box? (reviewer decision, 2026-12-07)

The 3B prompt said "Enter adds a new line; the button sends". The 3B build did the opposite (Enter sent, Shift+Enter added a line) and did not list that under Deviations. On a phone, which has no Shift+Enter, nobody could write two lines, and the return key sent half-written messages. Dave decided on 2026-12-07.

```
Blocked on: Nothing; decided by Dave, recorded for the file.
I read: PRD §8, C-11, DS-S03, `src/features/chat/components/chat-composer.tsx`
Options: A) Mouse or trackpad: Enter sends, Shift+Enter adds a line. Touch (coarse primary pointer): Enter adds a line, only Send sends B) Enter adds a line on every device and only Send sends, as the 3B prompt said
Recommend: A — a phone gets multi-line messages and no accidental sends, and a desktop keeps the shortcut people expect from chat.
Meanwhile: Built with A in `src/features/chat/should-send-on-enter.ts`, with a Node test for all 16 combinations. The hint under the box follows the same media query.
```

### 3B corrections: a first-time email confirmation showed "link has expired"

Cause. The confirmation link uses the PKCE code exchange, not a token hash. Supabase's `/verify` confirms the address first, then redirects to `/auth/callback?code=...`. Turning that code into a session also needs a code-verifier cookie held by the browser that signed up. The exchange fails, with the account already confirmed, when the link is opened in another browser or device, when a later sign-up, reset request or Google click in the same browser replaced the verifier (`bad_code_verifier`), or when the app was opened at `127.0.0.1` while the link returns to `localhost`. In the same browser with nothing in between, the link signs the user in. The local Auth log holds one `bad_code_verifier` right after a `/verify` on 2026-12-07; it does not say whose attempt that was.

Changed. For a missing or replaced verifier, `/login` now shows "If you were confirming your email, it is confirmed. Sign in below to continue." Used and expired links keep the old message. So does a password reset link opened in another browser, because the person still needs a new link. `src/proxy.ts`, the gate, session handling and the database are unchanged.

Still true. The other browser is not signed in automatically, and a reset link must be opened in the browser that asked for it.

```
Blocked on: Nothing; for reviewer sign-off.
I read: PRD §1, B-01, N-17, SEC-01, SEC-C03, `src/app/auth/callback/route.ts`
Options: A) Keep the message fix: the user types their password once on the second device B) Change the confirmation and reset email templates to carry a token hash and verify it with `verifyOtp` on the server, which signs in from any browser; needs new email templates locally and in the hosted dashboard (Dave), callback changes, and a check on mail scanners that open links early
Recommend: A for the MVP — the account works and the wording is now right; take B only if opening the link on a phone must sign the user in.
Meanwhile: Built with A.
```

### 3B corrections: the closeout scan fails B-03 on the auth callback

```
Blocked on: Nothing; the scan ends in "SCAN: FAIL" for any change to `src/app/auth/callback/route.ts`.
I read: B-01, B-03, `.agents/skills/task-closeout/SKILL.md`
Options: A) Dave exempts `src/app/auth/callback/route.ts` from the B-03 scan line, since B-01 allows that route handler and it has to call Supabase B) Move the code exchange out of `src/app/` so the file holds no Supabase call
Recommend: A — the call predates this task and is the handler's whole job; B only moves it to satisfy a text search.
Meanwhile: Left the scan and the call as they are.
```

### 3B corrections: text typed while a message is sending is erased

**Resolved (2026-12-09): B (Dave).** The box is `readOnly` (not `disabled`, which would close a phone keyboard) while a send is in flight, with `aria-busy` on it and a spinner on the Send button, which stays focusable and ignores a second press. On success the draft clears; on failure the text stays and the error shows. A send lock taken before the first await closes the gap before the re-render. Tested in `src/features/chat/send-lock.test.ts` and in a production-build browser run (typing during a held send changed nothing; a second press saved no second message).

Read from the code, not reproduced. The message box stays editable during a send, and `chat-composer.tsx` clears the whole box when the send succeeds. This is older than these corrections.

```
Blocked on: Nothing; for a later small task.
I read: PRD §8, CS-05, `src/features/chat/components/chat-composer.tsx`
Options: A) Clear the box only if it still holds what was sent B) Make the box read-only while sending
Recommend: A — nothing typed is lost and the box never locks.
Meanwhile: Not changed.
```

### App shell: phone layout (reviewer decision, 2026-12-07)

```
Blocked on: Nothing; for reviewer sign-off.
I read: C-11, DS-S03, L-23 (Mobbin iOS: Lloyds, Fidelity and Google top tab rows)
Options: A) A top bar in two short rows below `sm`: the BrandLogo, then Requests, Availability and the Profile link (initials plus the name, which truncates) B) A bottom tab bar
Recommend: A — the three labels fit on one row at 360 px (the row is 46 px tall, no sideways scroll), a top bar keeps clear of the chat box at the bottom of `/bookings/[id]`, and a bottom bar would need icons, which DESIGN.md does not name (DS-S02).
Meanwhile: Built with A. The logo and the three items do not fit on one 360 px row, so the logo sits above them; from `sm` they share one row.
```

### App shell: laptop layout (reviewer decision, 2026-12-07)

```
Blocked on: Nothing; for reviewer sign-off.
I read: the proposal above, `PageContainer` (`max-w-2xl`), L-23 (Mobbin web: Link, Substack sidebars)
Options: A) A left sidebar from `lg` (240 px): BrandLogo, then the three links, with the account link last B) The top bar at every width
Recommend: A — it is what the proposal asked for, and at 1024 px and up the 672 px reading column still fits beside it, so no page gets narrower or wider.
Meanwhile: Built with A. From `sm` to `lg` the top bar is one row. Measured at 1280 px: the content column stays 672 px on every shell screen.
```

### App shell: the three nav items and their order (reviewer decision, 2026-12-07)

```
Blocked on: Nothing; for reviewer sign-off.
I read: AGENTS.md section 4 routes, PRD §2, §5, §7
Options: A) Requests, Availability, Profile (own `/profile/[userId]`, initials and name) B) Profile first, as in the proposal's account block at the top
Recommend: A — Requests is the home screen since signed-in `/` goes there, Availability is the other screen a tutor returns to, and Profile last puts the account next to the edge, where most apps keep it.
Meanwhile: Built with A. `/requests/*` marks Requests; `/availability` marks Availability; own profile and `/profile/edit` mark Profile; `/bookings/[id]` and another person's profile mark nothing (`src/features/app-shell/active-nav-item.test.ts`).
```

### App shell: sign-out stays on the profile screen (reviewer decision, 2026-12-07)

```
Blocked on: Nothing; for reviewer sign-off.
I read: CS-01, `src/features/profile/components/profile-view.tsx`
Options: A) Keep the one Sign out button on the own profile; the shell links there B) Add a second Sign out to the shell
Recommend: A — one sign-out path to keep CS-01-correct, and the profile is now one tap away from every signed-in screen.
Meanwhile: Built with A.
```

### App shell: no notification bell until Phase 4 (reviewer decision, 2026-12-07)

```
Blocked on: Nothing; for reviewer sign-off.
I read: P-01, P-03, the proposal above (which listed `/notifications` and a bell)
Options: A) Leave the bell and the `/notifications` link out until Phase 4 builds that screen B) Add a placeholder now
Recommend: A — `/notifications` is a Phase 4 route and a placeholder would be building ahead (P-01).
Meanwhile: Built with A. Phase 4 adds the bell to `src/features/app-shell/components/app-nav.tsx`.
```

### App shell: `/guidelines` stays outside the shell (reviewer decision, 2026-12-07)

```
Blocked on: Nothing; for reviewer sign-off.
I read: R-04, PRD §14, the proposal above ("the shell would replace that [Back link] too")
Options: A) Leave `/guidelines` outside the shell, with its stopgap Back link B) Show the shell on `/guidelines` for signed-in readers only
Recommend: A for now — the page is readable signed out, so it would need two layouts; B is a small follow-up if you want the signed-in reader to keep the nav there.
Meanwhile: Built with A. `/guidelines` and its Back link are unchanged.
```

### App shell: an image-like id skipped the eligibility gate (fixed, Dave to confirm)

Found while proving N-01. The proxy matcher skipped any path ending in `.png`, `.svg` and similar, at any depth. So for a signed-in user who had not confirmed eligibility, `/requests/x.png`, `/profile/x.png` or `/bookings/x.svg` never reached the gate and rendered the real screen, now with the shell, their name and the nav. The screens' data calls still failed (the ids are not uuids, and RLS needs eligibility for writes), but the route rendered. This is older than the shell; the shell made the leak include the user's name.

```
Blocked on: Nothing; for reviewer sign-off, because `src/proxy.ts` is security-sensitive.
I read: N-01, R-08, SEC-03, `src/proxy.ts`
Options: A) Skip the proxy only for image files at the root (`[^/]*\.(svg|png|…)$`); `/icons/` and the manifest keep their own exclusions B) Leave the matcher and add an eligibility check inside the shell layout as well
Recommend: A — one character class closes it at the boundary N-01 names; B would be a second gate in a client-facing layout.
Meanwhile: Built with A, in its own commit. Checked on `next start`: the three paths above now give the unconfirmed user only the eligibility modal (raw HTML and RSC hold no nav label and no name), signed out they go to `/login?next=`, and `/icons/icon-192.png` and `/manifest.webmanifest` still load signed out.
```

Seen and not fixed: a signed-out request for `/sw.js` is redirected to `/login`, because the matcher does not skip it. This is older than the shell. It matters for Phase 5 PWA hardening, not for this task.

### Icon package for the app shell

**Resolved (2026-12-08): icon package approved by Dave** ("we can add an icon package, i approve it, lucidicons or heroicons should do"). Chose `lucide-react` over Heroicons: it has no dependencies and each icon has its own import path (`lucide-react/icons/<name>`), so only the icons used ship. It also has outline icons for every nav item (`ClipboardList`, `CalendarClock`, `User`). This also settles DS-S02, since `DESIGN.md` names no icon set. The AGENTS.md stack table has no icon row; Dave may add one.

### App shell polish: icon size and the current-item cue (reviewer decision, 2026-12-08)

```
Blocked on: Nothing; for reviewer sign-off.
I read: L-20, DS-01, DS-04, DS-07, `docs/design/DESIGN.md` (no icon-size token; `spacing.compact` 4px is named for icon-to-label gaps)
Options: A) Icons at `size-5` (20 px: the `sm` line-height token and a 4 px spacing step, the size the app already uses for its other icons), 4 px gap (`gap-1`, `spacing.compact`); current item = grey box, darker text and semibold, inactive = regular weight B) Add an icon-size token to DESIGN.md (Dave runs `npm run tokens`) and keep the weight the same on all items
Recommend: A — no new token is needed, and the weight change gives a cue beyond colour now that the underline is gone (the grey box is only 1.2:1 against the bar).
Meanwhile: Built with A.
```

### Availability: deleting an extra range once the Remove link is gone

**Resolved (2026-12-09): A (Dave).** The text Remove link is gone and the switch alone turns a day on and off. Without a delete control, a range added with "Add hours" could never be removed.

```
Blocked on: Nothing; decided by Dave, recorded for the file.
I read: PRD §7, C-11, DS-10, `src/features/availability/components/weekday-row.tsx`
Options: A) An icon-only trash button (Lucide `Trash2`, name `Remove {day} hours {n}`) on the second and later ranges; the first range is cleared only by the switch B) One range per day and no "Add hours" C) Leave the Remove link as it is
Recommend: A — keeps several ranges per day and drops the text link, with no dead end.
Meanwhile: Built with A. The first range keeps an empty 44 px slot from `sm` up so its fields line up with later ranges; on phones the fields stack, so no slot is needed.
```

### Floating phone nav: tokens, short label and safe area (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: L-20, DS-01, DS-04, B-09, `docs/design/DESIGN.md` §4-5 (shape and elevation)
Options: A) Bar = `rounded-card` (12 px; the items inside keep `rounded-button`, 8 px, so the corners nest), `shadow-modal` (the existing raised-surface token) and an `outline-variant` border; 16 px from the edges; the Profile cell reads "Profile" on phones and the name from `sm`; the bottom gap adds `env(safe-area-inset-bottom)` without changing the viewport meta B) New tokens for a floating bar, the name in the phone cell, and `viewport-fit=cover` in the root layout
Recommend: A — no new token; a third of a 360 px bar cannot show a name; and `viewport-fit=cover` would let every screen, including sign-in and the landing page, run under the notch in landscape, so it belongs with Phase 5 PWA hardening.
Meanwhile: Built with A. In a browser the safe-area value is 0 and the browser keeps the page clear of the home bar itself; in an installed app or a Capacitor webview that extends under it, the bar moves up by the inset.
```

### Floating phone nav: when the bar steps aside (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: B-09, Dave's task note ("CSS only if possible")
Options: A) CSS only: below `sm`, hide the bar while any `textarea` or `input` other than a checkbox or radio has focus (`group-has-[…]` on the shell) B) A script that watches the visual viewport for the on-screen keyboard
Recommend: A — no listeners and it works in a webview; it also hides for time inputs, whose native picker would sit where the bar is.
Meanwhile: Built with A. Selects keep the bar, since they open a picker rather than a keyboard.
```

### `/chat`: one route for the chat list and one conversation

**Resolved (2026-12-09): `/chat` approved by Dave** ("approve", answering "Do you approve one `/chat` route?"). One page: the list of the viewer's chats, and one conversation at `/chat?booking=<booking id>`. No page per chat. Rejected alternative: a chat overlay with no route of its own, which could not be linked to, would not survive a reload, and would not give the browser Back button a list to return to. Chat no longer lives inside `/bookings/[id]`, and that page gets no "Open chat" button (Dave). AGENTS.md section 4 already lists `/chat` (commit `e9fbad7`); PRD §8 still says chat sits on the booking screen and needs Dave's amendment.

### `/chat`: how the back button handles history (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: Dave's task note ("the browser Back button must not trap the user in a loop"), C-11
Options: A) The back button is a real link to `/chat`; a plain click goes back in history when the conversation was opened from the list on this page, and otherwise replaces the conversation entry with `/chat` B) Always push `/chat` C) Always `router.back()`
Recommend: A — no duplicate entries and no loop either way; B leaves list, chat, list in history, and C leaves the app when the chat was opened from a link.
Meanwhile: Built with A. Checked on `next start`: list, chat, back button, browser Back lands on the page before `/chat`; a direct link, then back, then browser Back does not return to the chat.
```

### `/chat`: the list has a cap and no "load more" (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: CS-S14, Dave's task note (no new database function, view, table or column)
Options: A) Read the newest 100 bookings by creation time, sort them by last activity in the browser, and say "Showing your 100 most recent chats." when the cap is reached; read up to 1,000 unread rows for the dots B) Paginate, which needs the database to sort by last message time (a view or function), which the task rules out
Recommend: A — a student will not reach 100 sessions in the MVP, and the cap is stated on screen rather than hidden.
Meanwhile: Built with A. If the cap ever matters, a view ordered by last activity is the clean fix and needs Dave's approval.
```

### `/chat`: the list is not live (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: N-06, CS-02, PRD §8
Options: A) Refresh the list when it mounts and when the window regains focus B) One Realtime channel per booking while the list is open
Recommend: A — B breaks the one-channel-per-open-booking rule and grows with every booking.
Meanwhile: Built with A. A conversation stays live on its own booking channel. A new message from someone else shows in the list the next time it is opened or the window is focused.
```

### `/chat` and the phone nav: the pill radius token (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: L-20, DS-01, `docs/design/DESIGN.md` §4 (`shape.button-pill`, 9999px, "Optional pill variant for primary CTAs")
Options: A) Use `rounded-button-pill` for the floating nav bar, its current item, the message bar and the round Send and back buttons B) Add a separate `shape.nav-pill` token (Dave edits DESIGN.md and runs `npm run tokens`)
Recommend: A — it is the only fully round semantic token that is not for avatars or badges, and the nav items and Send are buttons; from `sm` the nav items keep `rounded-button`.
Meanwhile: Built with A. Measured at 360 px: bar and current item both compute to 9999px.
```

### `/chat`: a signed-out link loses the conversation after sign-in (seen, not fixed)

Signed out, `/chat?booking=<id>` redirects to `/login?booking=<id>&next=%2Fchat`. The proxy puts only the path in `next`, so after signing in the user lands on the list, not the conversation. This is older than `/chat` (it applies to every query string). Not changed here because `src/proxy.ts` and SEC-04 are security-sensitive.

```
Blocked on: Nothing; for a later small task.
I read: N-01, SEC-04, `src/proxy.ts`, `src/lib/auth/safe-redirect.ts`
Options: A) Put path plus query in `next` and keep `getSafeRedirectPath` as the guard B) Leave it
Recommend: A — one line in the proxy, still a relative path, and it helps every deep link.
Meanwhile: Not changed.
```

### Profile: sign-out errors are now shown (deviation, 2026-12-09)

While moving Sign out onto one row with Edit profile, I found that a failed sign-out showed nothing. It now shows the mapped message in an alert under the row (C-06). `useSignOut` and its channel handling are unchanged.

### Chat: the quiet Send colour (reviewer decision, 2026-12-09)

```
Blocked on: Nothing; for reviewer sign-off.
I read: DS-07, L-20, `docs/design/DESIGN.md` (`secondary`: "Low-emphasis buttons"), Dave's request for a more subtle Send
Options: A) `secondary` fill with an `on-secondary` icon (7.09:1 icon on fill, 7.09:1 circle on the white bar) B) `primary-container` with `on-primary-container`, as suggested (icon 13.78:1, but the circle is 1.28:1 on the white bar, under the 3:1 asked for)
Recommend: A — the nearest quiet pair that passes both checks; it is already the Edit profile fill. Disabled uses `surface-container-high` with an `on-surface-variant` icon (4.09:1 icon; the grey circle is 1.18:1 on the bar, exempt as disabled, and the icon keeps it visible).
Meanwhile: Built with A.
```

### Chat: pressing Send on a phone missed the button (fixed, 2026-12-09)

Found while checking the disabled Send. On a phone the nav hides while the message box has focus, and the bar drops to the bottom. Pressing Send took focus from the box on pointer-down, so the nav came back, the bar moved up 88 px, and the click landed where Send used to be: nothing was sent. Older than this task (it came with the `/chat` layout); the earlier check sent with Enter. Fixed by keeping focus in the box on pointer-down (`preventDefault` on `mousedown`), the usual chat pattern, which also keeps the phone keyboard open. Tab still reaches Send. Checked on `next start` at 360 px with touch: a tapped Send now sends and arrives live on the other account. A real phone is still untested.

### `rounded-chip` is not a token (seen, partly fixed, 2026-12-09)

`DESIGN.md` has no chip radius, so the class `rounded-chip` generates no CSS. The "Booked" chip on `/availability` used it and showed square corners; it now uses `rounded-badge` (`shape.badge`, the status-pill radius), since "Booked" is a status. Two loading skeletons in `src/features/requests/components/requests-list.tsx` still use `rounded-chip` and render square. Not changed, because that file is outside this task.

```
Blocked on: Nothing; for a later small task.
I read: L-20, DS-01, `docs/design/DESIGN.md` §4 (shape scale)
Options: A) Change the two skeletons to `rounded-badge`, to match the subject chips they stand in for B) Add a `shape.chip` token to DESIGN.md (Dave runs `npm run tokens`)
Recommend: A — no new token; the chips they imitate are pill-shaped.
Meanwhile: Not changed.
```

### Phase 3: `create-daily-room` runs from the database (answered by Dave, 2026-12-09)

```
Blocked on: Nothing; DB-13 asked for Dave's confirmation before building.
I read: DB-13, R-01, N-15, SEC-05, SEC-15
Options: A) Trigger `create-daily-room` from the database with `pg_net` after `book_slot` writes the times and `daily_room_url` is still NULL B) Call it from the browser after booking
Recommend: A — room creation does not depend on the browser surviving.
Answer: Dave confirmed A on 2026-12-09 ("yes, do it from the database").
```

### Sessions list: "too close" line vs R-11 wording (raised 2026-12-10)

R-11 in AGENTS.md says a card shows "nothing when the session is closed or the cut-off has passed". The Phase 3E task (Dave, 2026-12-10) asks for the plain line "Too close to the start to reschedule" once the cut-off has passed. The card follows the task: it shows that line, with no button. A closed session (past, or a session in progress) shows nothing, as R-11 says.

```
Blocked on: Nothing; built as the task asked. Needs a yes or no.
I read: R-11, R-09, Phase 3E task text
Options: A) Keep the "Too close to the start to reschedule" line (as built) B) Show nothing after the cut-off, as R-11 reads
Recommend: A — it tells the person why there is no button; if kept, R-11's wording could say so.
Meanwhile: Built A. One constant (`SESSION_TOO_CLOSE_COPY`) and one branch in `sessionCardAction` to change for B.
Answer: Dave chose A on 2026-12-10 ("yes"). R-11 in AGENTS.md now says the card shows the "Too close" line after the cut-off.
```

### Raw zone names left on three screens (seen 2026-12-10)

Phase 3E added `formatTimeZoneName` (`src/lib/time/zone-name.ts`) and used it on `/bookings/[id]`, the slot picker note and the Sessions cards, as asked. Three other places still show the IANA id: the "Session: … (America/Los_Angeles)" line on `/requests/[id]` (`booking-summary-line.ts`), "Times are in your time zone: …" in the preferred-times picker on `/requests/new`, and "Times are in …" on `/availability`. The slot buttons on the picker also still read "1:00 PM to 2:00 PM", while session lines now read "1:00–2:00 PM".

```
Blocked on: Nothing; outside this task.
I read: B-07, N-20, DS-15
Options: A) Use `formatTimeZoneName` in those three places, and the en dash in the slot buttons, in one small task B) Leave them
Recommend: A — one helper call each, same look everywhere.
Meanwhile: Not changed.
Answer: Dave chose A on 2026-12-10 ("yes"). Queued as a small task after video (3C).
Done: 2026-12-13, branch phase-3/zone-names
```

### Video: is Digital Samba's generated room name random? (raised 2026-12-10)

SEC-15 asks for a provider-generated room name that is confirmed random, not sequential or guessable. `create-video-room` never sends `friendly_url`, so Digital Samba names each room. Its REST docs say only "If you don't provide a friendly_url ... the API will auto-generate one", with examples such as `l5zIyafmlEFMPKA` (15 characters) and `qQJbdgI7tQsUwzhHS2cC5YeOZWwL05FT` (32 characters). They do not say how it is generated. The docs also say the room UUID (`id`) opens the same room. Rooms are `public` (no token), so the URL is the key; it leaves the database only in state `ready` (N-15), and each room holds at most 2 people.

```
Blocked on: Nothing; built with the provider's name. Needs a yes or no.
I read: SEC-15, R-10, Digital Samba REST docs (Create room, 2026-12-10)
Options: A) Accept the provider's name (built; long, mixed-case, looks random) B) Change SEC-15 so create-video-room sends its own 32-character name from crypto.getRandomValues as friendly_url
Recommend: A — the name looks random and the URL is hidden until 10 minutes before the start; B is a one-line change if you want certainty you can read in our code.
Meanwhile: Built A. ROOM_SETTINGS in supabase/functions/create-video-room/digital-samba.ts is the one place to change for B.
Answer: Dave chose A on 2026-12-11. To confirm: the first real room's name in the Digital Samba dashboard should be long and mixed-case; if it looks sequential, switch to B.
```

### Video: the call screen keeps the call after the other person leaves (decision, 2026-12-10)

R-06 completes the session when either person leaves. If the other person leaves first, the session becomes `completed`, but a call already on screen stays open: `/bookings/[id]/call` stops asking the server once it is `ready`, even when the tab regains focus. Reloading the page shows "This session has ended". This keeps the call from vanishing mid-sentence. Say if you want the screen to close the call as soon as the other person has left instead.

### Video: SDK version and console lines (seen 2026-12-10)

`@digitalsamba/embedded-sdk` is pinned at 0.0.59, its `latest` tag; every release is 0.0.x and none is marked alpha, beta or rc. The SDK prints its version with `console.log` when the call opens. A refused `get_call_access` (someone outside the booking) shows the browser's own "400 (Bad Request)" network line in the console, as other refused RPCs do; the screen shows its plain "not available" panel.

### Raw zone names left in the `/availability` notice (seen 2026-12-13)

When the saved zone differs from the browser's, `/availability` still shows two raw IANA ids: "These hours were saved in America/Chicago. Your browser is set to America/Los_Angeles." (`availability-view.tsx:153`) and the button "Use America/Los_Angeles instead" (`availability-view.tsx:156`). The line above them now says "Times are in Central Time." One catch: two different zones can share a plain name (America/New_York and America/Detroit are both "Eastern Time"), and the notice would then name the same zone twice.

```
Blocked on: Nothing; outside this task.
I read: B-07, N-20, DS-15
Options: A) Use `formatTimeZoneName` in the notice and the button, and keep the raw ids only when both plain names are the same B) Leave the raw ids
Recommend: A — the notice then matches the line above it and still tells two zones apart.
Meanwhile: Not changed.
Answer: Dave chose A on 2026-12-13.
Done: 2026-12-13, branch phase-3/zone-names
```

### Ratings: nobody sees the comment in the app (raised 2026-12-13)

The rating dialog has an optional comment, as PRD §11 defines. No screen shows it: the PRD makes only the average and the count public. The database lets the two participants of the booking read it (N-11), so the person rated could read it outside the screens. `/guidelines` already says individual ratings are visible to the two people in a booking, but the dialog itself does not.

```
Blocked on: Nothing; built as the PRD says. Needs a decision before real users write comments.
I read: PRD §11, PRD Assumptions, N-11, SEC-16
Options: A) Leave it as built B) Add one line under the comment box that says who can read it C) Show the received comment on /bookings/[id]
Recommend: B — people should know the other person can read it before they write. It is one sentence and no new screen.
Meanwhile: Built A. The viewer sees only the stars they gave, never the rating they received.
Answer: Dave chose B on 2026-12-13.
Done: 2026-12-13, branch phase-4/ratings
```

### Ratings: the average does not follow a manual edit (raised 2026-12-13)

PRD §11 recalculates the average on insert only, and clients cannot edit or delete a rating. If Dave deletes or changes a row in the Supabase table editor (for example an abusive comment), `avg_rating` and `rating_count` stay as they were until that person is rated again.

```
Blocked on: Nothing; built as the PRD says.
I read: PRD §11, N-14, DB-06, DB-S03
Options: A) Leave it B) Run the same recalculation after UPDATE and DELETE too (one small migration)
Recommend: B, together with the report and block task, because that is when a rating is most likely to be removed by hand.
Meanwhile: Built A.
Answer: Dave chose B on 2026-12-14.
Done: 2026-12-14, branch phase-4/report-block
```

### Reports: no limit on how many one person can send (raised 2026-12-14)

PRD §12 sets no limit on reports, so none is built. One signed-in person with a script could send thousands: each one saves a row of up to 1,000 characters and sends one Slack alert. The dialog stops a double click, but that is only the screen. Suspending the person stops it at once, because a suspended person cannot insert a report (N-05).

```
Blocked on: Nothing; built as the PRD says. Needs a decision before real users arrive.
I read: PRD §12, R-13, N-19, B-02
Options: A) Leave it as built, and suspend anyone who floods B) Cap reports per reporter per day in the database (one small migration, for example 10 in any 24 hours; the dialog then says to try again tomorrow)
Recommend: B — it protects the Slack channel and the free database while you are away, and 10 a day is far more than an honest person needs.
Meanwhile: Built A.
Answer: Dave chose B on 2026-12-14.
Done: 2026-12-14, branch phase-4/report-cap
```

### Block: a blocked person can still join a session you already have (raised 2026-12-14)

A block does not cancel a booking (PRD §12 does not ask for it), and the block dialog says so. The call follows the same rule: for a `confirmed` session, `get_call_access` still gives both people the room once it opens, whoever blocked whom. Checked on the local database in task 4Z. Either person can still cancel the session until it starts.

```
Blocked on: Nothing; built as the PRD says. Needs a yes or no.
I read: PRD §9, PRD §12, R-02, R-12, N-11, N-15
Options: A) Leave it: a block stops new matches and claims only, and cancelling is a separate step B) Refuse the call to both people while a block exists (one small migration and one new panel text) C) Cancel their confirmed sessions when someone blocks
Recommend: A — the dialog already tells the person, and cancel is on the same screen. B without a cancel would leave the session to be marked no_show.
Meanwhile: Not changed.
```

### Phone nav: labels overlap when the text is enlarged (seen 2026-12-14)

At 360 px wide with text at 200%, the labels in the floating nav run into each other ("Requests", "Availability", "Sessions"). At normal text size, and with browser zoom down to 320 px wide, they fit. Related: the text sizes in the tokens are in px, so a larger default font size set in the browser has no effect; zoom does.

```
Blocked on: A design choice; not a trivial fix.
I read: C-11, L-20, DS-01, DS-03
Options: A) Let the labels wrap or the bar grow taller when the text is large B) Show icons only, with the label kept for screen readers, when the text is large C) Leave it, and change the text tokens to rem in DESIGN.md first
Recommend: A, in the Phase 5 cross-device pass — it keeps the words people need.
Meanwhile: Not changed.
```

### Loading bars are almost invisible on four screens (seen 2026-12-14)

The grey loading bars use `bg-surface-container-low` (`#F6F7F9`) on the page background (`#F9FAFB`), so a sighted person sees an empty page while data loads. Screens: `/notifications` (`notifications-view.tsx:31`), `/bookings` (`sessions-section.tsx:26`), the chat list (`chat-list.tsx:22`) and the conversation (`chat-thread.tsx:72`). `/requests` and `/requests/[id]` use the darker `bg-surface-container-high`, which shows.

```
Blocked on: Nothing; it changes the look of four screens, so it is yours to approve.
I read: C-14, DS-01, L-20
Options: A) Use `bg-surface-container-high` in those four places, as `/requests` does B) Leave it
Recommend: A — one existing token, four class names, no new design.
Meanwhile: Not changed.
```

### Touch targets: two that are under 44 px (seen 2026-12-14)

At 360 px wide, the days in the calendar on `/requests/[id]/book` are 42 px wide and 44 px high, because seven columns share the row. The "Guidelines & Policy" link inside the sentence in the eligibility modal is 19 px high.

```
Blocked on: Nothing.
I read: C-11, DS-04
Options: A) Reduce the card padding around the calendar on phones so each day reaches 44 px, and leave the link, because it sits inside a sentence B) Leave both
Recommend: A, in Phase 5 — the link is the usual exception for links in running text.
Meanwhile: Not changed.
```

### Code size: four components are over 150 lines (seen 2026-12-14)

`availability-view.tsx` (207), `subject-combobox.tsx` (204), `requests-list.tsx` (154) and `chat-composer.tsx` (151). Every file is under 300 lines. `google-mark.tsx` is longer too, but it is only the approved artwork.

```
Blocked on: Nothing; a refactor is not a trivial fix in a closeout.
I read: C-04
Options: A) Split the first two in Phase 5 and accept the last two, which are within a few lines B) Split all four C) Leave them
Recommend: A — C-04 says "about 150".
Meanwhile: Not changed.
```

### Chat: a failed "mark as read" leaves no trace (seen 2026-12-14)

`use-mark-chat-read.ts:21` has an empty `onError`. Showing the user nothing was a choice, but C-06 does not allow an error to be swallowed. `use-mark-notification-read.ts` handles the same case by logging a fixed event name.

```
Blocked on: Nothing.
I read: C-06, CS-03, SEC-07
Options: A) Log a fixed event name here too, with no ids B) Leave it silent
Recommend: A — the same pattern in both places, and still nothing on screen.
Meanwhile: Not changed.
```

### Dependencies: `npm audit` reports 10 findings under `next-pwa` (seen 2026-12-14)

7 moderate and 3 high, all in tools that `next-pwa` pulls in to build the service worker (`serialize-javascript`, `rollup-plugin-terser`, `workbox`, `glob`). npm offers no safe fix. No dependency was added or changed in Phase 4. They run during the build, not in the browser.

```
Blocked on: Nothing today; the fix would be Serwist, which L-01 locks behind a next-pwa build failure and your approval.
I read: L-01, L-04, SEC-C01, PRD Risks
Options: A) Accept for now, and decide in Phase 5 with the PWA hardening B) Approve Serwist now
Recommend: A — the build passes and the code at risk only handles our own files.
Meanwhile: Not changed.
```

### Rules files: four lines that no longer match what you approved (seen 2026-12-14)

The code follows your decisions; the text was not updated. Only you change these files (GIT-07).

```
Blocked on: Your edit.
I read: L-10, DB-05, DB-17, SEC-09, L-14
1) DB-05 and L-10 do not mention `profiles.timezone` (your 3A answer). Clients may write it.
2) DB-05 does not mention `messages.read_at` (3B). The receiver may set it.
3) DB-17 caps `messages.content` at 2000. The database and the app use 1,000 (3B).
4) SEC-09 still lists `notify-matching-tutors`, which became a database function on 2026-12-03.
Options: A) Update the four lines B) Change the code back
Recommend: A.
Meanwhile: Not changed. The audit test phase4_rule_audit pins what is built.
```

### Tests: the chat "mark as read" test asks for Vitest, which the repo does not have (seen 2026-12-15)

The Phase 4 small-fixes brief asks for a Vitest test beside the notification hook test, proving `console.error` is called once with `'mark_chat_read_failed'` and nothing is rendered. The repo has no Vitest, Testing Library or jsdom. `npm test` runs Node's built-in `node:test` over `src/**/*.test.ts`. There is also no notification hook test to copy: `mark_notification_read_failed` appears only in the hook and in `queries.ts`. The hook change itself is done and committed.

```
Blocked on: How to test a React Query hook when the brief also says to add no dependency.
I read: L-04, C-10, CS-03, CS-S04, U-03; the brief's "adds no ... dependency"
Options: A) Approve dev-only Vitest, @testing-library/react and jsdom, and test the hook as written, including "nothing rendered" B) No new package: move the hook's onError into a small exported function and test it with node:test (proves the exact log line, not "nothing rendered") C) No test now; mark it unverified and decide in Phase 5
Recommend: B. It stays inside "no dependency", and the hook adds no UI in its code, which review can see.
Meanwhile: The log line is committed and build, typecheck, lint and the 215 node:test tests pass. The test is not written.
```

**Answered (Dave, 2026-12-15): B.** No new package. The log call lives in `src/features/chat/log-mark-chat-read-failure.ts` (plain `.ts`, no React imports), and the hook calls it from `onError`. `log-mark-chat-read-failure.test.ts` (node:test) checks that `console.error` is called once, with exactly one argument, `'mark_chat_read_failed'`. It failed first because the module did not exist, then passed once the function was added.

### Chats: a no-show chat sits under "Active" although it takes no messages (seen 2026-12-16)

The collapsible-sections brief splits `/chat` into "Active" (booking still `confirmed`) and "Closed", using each item's `isClosed` flag. Today that flag is true only for `completed` and `cancelled` (`src/features/chat/chat-list.ts`, `buildChatList`). A `no_show` booking therefore lands in "Active" and shows no "Closed" chip. The database is stricter: `private.messages_before_insert` rejects any message unless the booking is `confirmed`, and the conversation screen (`chat-thread.tsx`) already treats every status other than `confirmed` as read-only. So the chat opens read-only, but the list calls it active.

```
Blocked on: Which group a no-show chat belongs in.
I read: PRD §8, §10; N-10, N-12; the brief's "Active (booking still confirmed)" and "use each item's existing isClosed flag"
Options: A) Keep isClosed as it is: no_show stays under "Active" B) Set isClosed to "status is not confirmed" in buildChatList, so no_show moves to "Closed" and gets the "Closed" chip, matching the database and the conversation screen (one line, plus a test)
Recommend: B. The list then says the same thing as the database: you cannot write in a no-show chat.
Meanwhile: Built with the existing flag (A), as the brief says. Nothing else waits on this.
```

**Answered (Dave, 2026-12-16): B.** `buildChatList` now sets `isClosed` to "status is not `confirmed`", so a `no_show` chat moves to "Closed" and gets the "Closed" chip, matching the database (N-12) and the conversation screen. `chat-list.test.ts` covers `no_show`. The change is in the web app, so the installed phone app gets it with the next deploy.

### PWA: a webpack build makes the service worker but loses all Tailwind styles (seen 2026-12-16)

Option A of the service-worker question (`next build --webpack`) was tried locally. The build exits 0 and `next-pwa` 5.6.0 writes `public/sw.js` and `public/workbox-86a8e45e.js` (`[PWA] Service worker: …/public/sw.js, url: /sw.js, scope: /`). But the CSS is broken: the largest stylesheet (22.7 KB) holds no Tailwind utility at all (`.flex`, `.bg-primary`, `.min-h-11`, `.rounded-card`, `.pb-floating-nav`: 0 matches), and the raw at-rules from `tailwindcss/index.css` (`@theme default …`, `@tailwind utilities`) pass through unprocessed. Only the `next/font` `@font-face` rules survive. Cause: Tailwind v4 is wired only through the Turbopack loader (`turbopack.rules` → `@tailwindcss/turbopack` in `next.config.ts`). The repo has no `postcss.config.*` and no `@tailwindcss/postcss`, which is how the Next.js 16 docs (`01-getting-started/11-css.md`) wire Tailwind for a webpack build. Nothing was committed; the build script is still `next build`.

```
Blocked on: A webpack build (the only way next-pwa runs) ships the app without its Tailwind styles.
I read: L-01, L-04, P-04, B-10; next/dist/docs 02-guides/upgrading/version-16.md ("--webpack") and 01-getting-started/11-css.md (Tailwind via @tailwindcss/postcss)
Options: A) Another fix inside next-pwa: add Tailwind's official PostCSS plugin `@tailwindcss/postcss` (dev dependency, same version as `tailwindcss`) and a `postcss.config.mjs`, then build with `--webpack`. Turbopack dev keeps its loader. Needs your OK under L-04, then a side-by-side visual check. B) Serwist (needs your approval, L-01) C) Skip: no service worker for the MVP; the PWA installs from the manifest without one
Recommend: A. It keeps next-pwa as L-01 asks, and the plugin is Tailwind's own, documented by Next.js for exactly this.
Meanwhile: Nothing changed. Production keeps building with Turbopack, styled, with no service worker, as before.
```

**Answered (Dave, 2026-12-16): A.** Add `@tailwindcss/postcss` (one dev dependency, approved under L-04) and a `postcss.config.mjs`, build production with `--webpack`, keep `next-pwa` (L-01). The plugin (4.3.3, matching `tailwindcss` 4.3.3) and the config are in. A clean `next build --webpack` now ships the full Tailwind stylesheet, rule for rule equal to the Turbopack one, and ten screenshots (login, requests, sessions, chat, a dialog; 390 px and 1280 px) render the same in both builds. The build script was not switched: see the next entry.

### PWA: next-pwa 5.6.0 never registers the service worker in an App Router app (seen 2026-12-16)

With the webpack build, `public/sw.js` is produced and precaches static assets only (53 JS chunks, 1 CSS file, 6 fonts, 2 build manifests, the 3 icons, the manifest). But nothing registers it: after signing in on `next start`, `navigator.serviceWorker.getRegistrations()` is empty and Cache Storage is empty. Cause: next-pwa adds its `register.js` to webpack's `main.js` entry (`node_modules/next-pwa/index.js`, the `config.entry` patch), which only the Pages Router loads. App Router pages load `main-app-*.js`, which holds no service-worker code. So `register: true` does nothing here.

Two more findings that matter for any fix:
- Signed out, `/sw.js` gets `307` to `/login?next=%2Fsw.js` from the proxy; the matcher must skip `sw.js` and `workbox-*.js` (root level).
- next-pwa's defaults `cacheStartUrl: true` and `dynamicStartUrl: true` add a `start-url` cache for `/`. Its `register.js` would `fetch('/')` on install, follow the signed-in redirect and store the server-rendered `/requests` page, which carries the viewer's name in the nav (B-10, CS-01). Any working setup needs `cacheStartUrl: false` and `dynamicStartUrl: false`.

```
Blocked on: Nothing registers next-pwa's service worker in this App Router app.
I read: L-01, L-04, B-10, CS-01, N-01, P-04; next-pwa 5.6.0 index.js and register.js
Options: A) Stay on next-pwa and register it from the app: one small client component in the app shell calls navigator.serviceWorker.register('/sw.js') in an effect (application code, about 15 lines, no dependency); plus build with --webpack, cacheStartUrl and dynamicStartUrl false, and the proxy matcher change B) Serwist (needs your approval, L-01; it supports the App Router) C) Skip the service worker for the MVP: the app installs from the manifest without one, and keep production on Turbopack
Recommend: A if you want the worker for the demo (it stays inside next-pwa and caches only the static shell); otherwise C, which is the current state.
Meanwhile: Committed only the approved PostCSS plugin and config, which change nothing visible. Production still builds with Turbopack and has no service worker. The build script, the proxy matcher and next-pwa's options are unchanged.
```

**Answered (Dave, 2026-12-16): C.** Skip the service worker for now. Production keeps building with Turbopack, styled, with no service worker; the app still installs from the manifest. Reasons: `next-pwa` 5.6.0 does not register in an App Router app, and with B-10 (no signed-in pages cached) and no offline route a worker that holds only JS, CSS and fonts gives no visible offline behavior. The PostCSS plugin and `postcss.config.mjs` from the "Answered: A" entry above are **not** in `main`: they stay in commit `8c6b87f` on the unmerged local branch `phase-5/service-worker-webpack`, as groundwork. To revisit as PWA learning work: either register by hand with `cacheStartUrl` and `dynamicStartUrl` off and a proxy matcher change (option A of the last entry), or switch to Serwist, which needs Dave's written unlock of L-01.
