# PeerConnect

## Product Requirements Document — Revised After Structured Review

This version incorporates every fix agreed on in the Skeptic / Author / Engineer / Product Lead / Judge review of the generated PRD. Changes are marked with a FIX APPLIED note.

---

## Product Summary

PeerConnect is a peer-to-peer academic tutoring web app (Next.js PWA, mobile-ready later via Capacitor) for college and university students. There is a single account type: any user can toggle between "seeking help" and "offering to tutor" on a per-subject basis. A student posts a help request naming a subject and preferred times; matching tutors are notified, one claims it, which creates a booking; the two coordinate over in-app chat, meet on an embedded video call, and rate each other afterward. The platform is open across any school or institution, not limited to one campus, and has no school administration involvement or oversight. Eligibility (college student, 18+) is self-attested at signup, not verified. The entire stack runs on free tiers (Vercel Hobby, Supabase Free, Digital Samba free plan) with $0 budget and no credit card on file anywhere.

**FIX APPLIED:** Added "matching tutors are notified" to reflect the new active discovery mechanism, closing the gap between what this summary promised and what the product actually did.

---

## Problem Statement

Students frequently need quick, informal academic help in a specific subject, on a short timeline, from someone who actually understands the material, not from a paid tutor or a formal school tutoring center. Existing options are either informal (asking around, group chats) with no structure for scheduling or accountability, or formal (school tutoring centers, paid platforms) with overhead, cost, or eligibility requirements that don't fit a same-week or same-day need. PeerConnect solves the discovery and coordination problem: post what you need, get notified matches, book a time, meet on video, and build a reputation on both sides of the exchange, without payment or institutional gatekeeping.

**FIX APPLIED:** Reworded "get matched" to "get notified matches," now backed by an actual notification mechanism (see Functional Requirements) instead of depending on passive browsing alone.

---

## Goals and Non-Goals

### Goals

- Let any student post a subject-specific help request and have matching tutors actively notified, not just passively discoverable.
- Let any student offer tutoring in subjects they know, using the same account.
- Provide end-to-end session logistics in-app: scheduling, coordination chat, video call, and post-session rating.
- Keep the entire system operable by a solo developer on $0 infrastructure spend.
- Provide a minimal but real safety mechanism (report, block, manual suspension, enforced immediately at the database layer) despite having no moderation staff.

### Non-Goals

- Verifying that a user is actually a currently-enrolled student (eligibility is self-attested only; see Risks).
- Any payment, invoicing, or paid-tutor marketplace mechanic.
- Any integration with a school's LMS, roster, or administration system.
- Multi-language UI support.
- Automated penalties for no-shows beyond status tracking (see Functional Requirements).
- A dedicated moderation admin panel or moderation team.

**FIX APPLIED:** Updated the matching goal to reflect active notification. Updated the safety goal to reflect immediate, database-level suspension enforcement rather than session-refresh timing.

---

## User Personas

Because PeerConnect has a single account type, both personas below describe modes of the same account, not separate user types.

**The Help Seeker.** A student with a specific, near-term academic need ("I don't get static equilibrium problems, exam is Thursday"). Wants to describe the problem, propose a few times they're free, and get matched quickly. Cares about the tutor actually knowing the subject (signaled by rating and tutor-subject tags) more than about credentials.

**The Peer Tutor.** A student confident in one or more subjects who wants to help others, build a visible rating, and do so on their own schedule. Sets weekly availability once, then gets notified when a request matches their tutor subjects and claims the ones that fit their free time. Cares about not getting double-booked and about being able to bail out cleanly (reschedule) without it looking like a no-show.

**[ASSUMPTION ADDED]** No third persona (e.g., "browsing tutor listings first" as in the originally-considered-and-rejected alternative flow) is included, since the brief locks the request-post-then-claim flow as the only matching mechanism for MVP.

**FIX APPLIED:** Updated the Peer Tutor persona from "reactively claims" (implying nothing prompts them) to "gets notified... and claims," matching the new notification mechanism.

---

## Functional Requirements

### 1. Signup, Auth, and Eligibility Gate

Screens: `/signup`, `/login`.

- Auth via Supabase Auth: email/password or Google OAuth. No `.edu` domain restriction is enforced at any layer.
- On first signup, before any other screen is reachable, the user must complete an onboarding step (`/onboarding/eligibility`) with two required checkboxes: (1) "I confirm I am 18 or older and currently enrolled as a college or university student," (2) acknowledgment of the Guidelines & Policy page, which includes a plain-language data statement.
- Submitting writes `profiles.age_eligibility_confirmed = true` and `profiles.policy_accepted_at = now()`. Both fields are false/null by default; any route outside `/onboarding/*` and `/login` redirects to `/onboarding/eligibility` if either is unset.
- This step performs no verification. It is a recorded claim only. This limitation is stated directly in Risks below, not implied.

### 2. Profile

Screens: `/profile/[userId]` (public view), `/profile/edit` (own profile).

- `profiles` table: `id`, `full_name`, `school_name` (nullable, free-text, unverified), `bio` (max 500 chars), `avg_rating` (computed), `rating_count` (computed), `is_suspended` (boolean, default false), `age_eligibility_confirmed`, `policy_accepted_at`.
- `subjects` table: `id`, `name`, `normalized_name` (unique, lowercase+trimmed on write).
- `user_subjects` table: `user_id`, `subject_id`, `role` (enum: tutor, seeking). A user can appear in both roles, for different or the same subject.
- Editing a subject list triggers autocomplete against existing `subjects.normalized_name` before allowing creation of a new row, preventing near-duplicate tags.

### 3. Post a Help Request

Screen: `/requests/new`.

- `requests` table: `id`, `requester_id`, `description`, `preferred_times` (jsonb array of UTC datetime ranges), `status` (enum: open, claimed, expired, cancelled), `created_at`, `expires_at` (created_at + 7 days).
- `request_subjects` join table: `request_id`, `subject_id` (a request can carry more than one subject tag).
- A user may have at most 5 requests with `status = 'open'` at once; the "Post a Request" button is disabled past that cap with an inline explanation.
- A daily scheduled Edge Function sets `status = 'expired'` on any request where `expires_at < now()` and `status = 'open'`.

### 4. Subject-Match Notification (new)

- On successful insert into `requests` and `request_subjects`, a Postgres trigger or Edge Function finds every user with a matching `role = 'tutor'` row in `user_subjects` for the request's subject(s), excluding: the requester, any user in a `blocks` relationship with the requester (either direction), and any user with `is_suspended = true`.
- For each matching tutor, insert a row into `notifications` with `type = 'matching_request'` and a payload referencing the request id.
- This closes the gap between the Problem Statement's promise of quick matching and a purely passive browse-only discovery model. Without this, a tutor only finds a request by chance.

**FIX APPLIED:** New functional requirement. This was the single highest-severity finding in the review: the product promised speed but had no active discovery mechanism.

### 5. Browse and Search Requests

Screen: `/requests` (list), filterable by subject via a dropdown backed by `subjects.normalized_name`.

- Only rows with `status = 'open'` are shown, excluding the viewer's own requests and any requester the viewer has blocked (or who has blocked the viewer).
- Each list item shows: subject tag(s), truncated description, requester's `avg_rating`, and time since posted.

**FIX APPLIED:** Added explicit block filtering to the browse view to match the enforcement now added to the claim function below.

### 6. Matching / Claim Flow

Screen: `/requests/[id]`, with a "Claim this request" button.

- **Atomic claim with safety checks:** the `claim_request(request_id, tutor_id)` Postgres function, inside a transaction, first verifies the calling tutor's `profiles.is_suspended = false` and that no row exists in `blocks` between the tutor and requester in either direction. If either check fails, the function raises an error and no claim occurs. If both pass, it runs `UPDATE requests SET status = 'claimed' WHERE id = $1 AND status = 'open' RETURNING id`. Zero rows returned means the request was already claimed by someone else; the client shows an error and refreshes the list. One row returned means the same function inserts a row into `bookings` as part of the same transaction.
- `bookings.request_id` has a UNIQUE constraint as the hard backstop against a duplicate booking even if the status check above ever races.

**FIX APPLIED:** Added suspension and block checks directly inside the claim transaction. Previously, a suspended or blocked user could still claim a request via a direct or shared URL, since the block only filtered the browse list, not the claim action itself.

### 7. Scheduling and Booking

Screens: `/availability` (tutor sets a weekly template), `/requests/[id]/book` (requester picks an open slot), `/bookings` (the viewer's sessions, upcoming and past, R-11), `/bookings/[id]` (confirmation and detail view).

- Weekly availability is implemented as a template (`availability_templates`: `tutor_id`, `day_of_week`, `local_start_time`, `local_end_time`, `timezone`), materialized nightly by a scheduled Edge Function into concrete UTC rows in `availability_slots` (`id`, `tutor_id`, `start_utc`, `end_utc`, `is_booked`) for the next 14 days.
- If a request's `preferred_times` fall beyond the next 14 days of materialized slots, the booking screen shows "No slots available in the next 14 days — check back closer to your preferred time" rather than an empty, unexplained list.
- `react-day-picker` renders open slots using each user's browser-detected timezone for display only; the stored value stays UTC.
- Booking a slot sets `availability_slots.is_booked = true` and writes `bookings.scheduled_start_utc` / `scheduled_end_utc`.
- The `/bookings/[id]` confirmation screen displays the session time in both parties' local time explicitly, labeled by name.
- On `/bookings/[id]` the Cancel button sits beside "Pick a time" in the status card. Cancel follows the rules in R-02.
- `/bookings` ("Sessions" in the nav) lists every booking the viewer is part of, as tutor or requester, in two sections: Upcoming and Past. Each card shows the other person, the subject, the time in the viewer's zone, the status and the reschedule state ("N reschedules left" with a Reschedule action, or "No reschedules left" once the limit is used). Reschedule follows §13.
- `bookings` table: `id`, `request_id` (unique), `tutor_id`, `requester_id`, `scheduled_start_utc`, `scheduled_end_utc`, `status` (enum: confirmed, completed, cancelled, no_show), `reschedule_count` (default 0), `daily_room_url` (nullable), `created_at`.

**FIX APPLIED:** Added the explicit "no slots in the next 14 days" state, closing an edge case where the materialization window and a request's preferred times could silently mismatch.

### 8. In-App Chat

Screen: `/chat`, one page. With no query it lists the user's chats (the other person's name, the latest message, its time, an unread dot, and a "Closed" label once the booking is completed or cancelled). `/chat?booking=<id>` opens one conversation, with a back button to the list. Chat is live from the moment the booking row is created. `/bookings/[id]` has no chat panel.

- `messages` table: `id`, `booking_id`, `sender_id`, `content`, `created_at`, `read_at` (nullable), delivered via Supabase Realtime on a channel scoped to `booking_id`.
- Rate limit: a trigger or Edge Function rejects an insert past 20 messages in the trailing 60 seconds on that `booking_id`.
- Chat is text-only; no file, image, or link-preview attachments in MVP.
- Chat remains readable, but not writable, once `bookings.status` moves to completed or cancelled, so either party can reference prior coordination if a dispute or rating disagreement arises.
- The chat list refreshes when it opens and when the window regains focus. Only an open conversation is live over Realtime.

**FIX APPLIED:** Added the read-only-after-completion rule, which was previously unspecified.

### 9. Embedded Video Call

Screen: `/bookings/[id]/call`, reachable once `now() >= scheduled_start_utc - 10 minutes`.

- On booking confirmation, an Edge Function creates a Digital Samba room and stores the URL in `bookings.daily_room_url` (the column keeps its name, R-10). The call screen embeds it in an iframe.
- When the call ends (the provider's client-side leave event; there is no webhook, R-06), `bookings.status` is set to completed and the client navigates to the rating modal.

### 10. No-Show Detection (new)

- An hourly scheduled Edge Function sets `bookings.status = 'no_show'` for any booking still `confirmed` where `scheduled_end_utc` is more than 1 hour in the past. This is the only mechanism that ever sets the `no_show` status.
- This directly backs the claim made in Risks and Assumptions that no-show status is tracked; previously that status value existed in the schema but nothing ever set it.

**FIX APPLIED:** New functional requirement. The `bookings.status` enum already listed `no_show`, but no logic ever wrote it — a direct contradiction with Risks and Assumptions text that claimed it was tracked.

### 11. Two-Sided Rating

- A modal shown to both participants immediately after the call ends, and reachable afterward from `/bookings/[id]` if dismissed.
- `ratings` table: `id`, `booking_id`, `rater_id`, `ratee_id`, `stars` (1-5), `comment` (nullable), `created_at`, unique on (`booking_id`, `rater_id`).
- On insert, `profiles.avg_rating` and `profiles.rating_count` are recalculated for the ratee.

### 12. Report and Block

Actions available from `/profile/[userId]` and `/bookings/[id]`.

- `reports` table: `id`, `reporter_id`, `reported_user_id`, `booking_id` (nullable), `reason`, `status` (enum: open, reviewed, actioned), `created_at`. A new report notifies the developer via a database webhook (email or Slack incoming webhook).
- `blocks` table: `id`, `blocker_id`, `blocked_id`, `created_at`, unique on (`blocker_id`, `blocked_id`). A block excludes the blocked user from the blocker's browse view and prevents either party from claiming the other's requests (enforced in Section 6).
- **Enforcement mechanism:** the developer reviews a `reports` row manually and, if warranted, sets `profiles.is_suspended = true` directly in the Supabase table editor. Enforcement is immediate: every table's RLS policy includes a USING clause requiring the acting user's `is_suspended = false`, so a suspended user is blocked from all reads and writes on their very next request, not only when their session token happens to refresh. The client shows a "your account has been suspended" screen reactively whenever a request comes back RLS-denied.

**FIX APPLIED:** Replaced session-refresh-based enforcement with a database-level RLS predicate. The prior version left up to an hour's gap between a suspension being recorded and it actually taking effect.

### 13. Reschedule

- A "Reschedule" button on `/bookings/[id]`, visible to both participants until 1 hour before `scheduled_start_utc`.
- Rescheduling releases the current `availability_slots` row and lets the initiating party pick a new open slot, updating the booking's scheduled time and incrementing `reschedule_count`.
- At `reschedule_count >= 2`, the button is replaced with a message requiring cancellation and repost instead of a third reschedule.
- Every reschedule sends an in-app notification to the other party.
- A reschedule is rejected when less than 1 hour remains before `scheduled_start_utc`, measured on the server's clock.

### 14. Guidelines & Policy Page

Screen: `/guidelines`, linked from onboarding and the footer.

- Covers expected conduct, what reporting/blocking does and doesn't do, and a plain-language data statement (what's collected, why, not sold or shared), explicitly labeled a capstone-level simplification.

### 15. Notifications

- In-app only (a `/notifications` bell backed by a `notifications` table: `id`, `user_id`, `type`, `payload`, `read_at`). No push or email, since PWA push is unreliable on iOS ahead of the Capacitor wrap.
- Trigger events: new request matching your tutor subjects, request claimed, booking rescheduled, new chat message (if recipient isn't actively viewing that booking), new rating received, account suspended.

**FIX APPLIED:** Added "new request matching your tutor subjects" as the first, most important trigger event, tied to the new Section 4 notification requirement.

---

## Technical Requirements

- **Frontend:** Next.js (App Router), next-pwa for the service worker/offline shell, Tailwind CSS, following the locked design system.
- **State/data:** Zustand for local/UI state, TanStack Query for all server-state fetching/caching against Supabase.
- **Backend:** Supabase Postgres for all tables above; Supabase Auth; Supabase Realtime for chat; Edge Functions for nightly availability materialization, request expiry sweep, subject-match notification, hourly no-show sweep, video room creation, chat rate-limit enforcement, and the report-notification webhook.
- **Row-Level Security:** every table has RLS policies restricting reads/writes to the relevant participant(s), and every policy additionally requires the acting user's `is_suspended = false` so suspension takes effect immediately, not on session refresh.
- **Realtime:** RLS must be enabled on `messages` (and any other Realtime-replicated table) so that Realtime broadcasts respect the same booking-scoped access restriction as direct table reads.
- **Video:** Digital Samba Embedded free plan (replaced Daily.co, R-10), one room per booking, created server-side; the developer key is never exposed client-side.
- **Scheduling UI:** react-day-picker; timezone conversion via the browser Intl API; all persisted times in UTC.
- **Hosting:** Vercel Hobby plan, single production environment, no staging environment.
- **Optional, non-mandatory:** Sentry free tier for error visibility. Not a required substitution to the locked stack.
- **PWA maintenance risk:** if next-pwa proves unstable with the current Next.js version during build, Serwist (same Workbox foundation, more actively maintained) is the named fallback.

**FIX APPLIED:** Added the Realtime + RLS requirement and the `is_suspended` predicate as a cross-cutting RLS rule, rather than a single mention scoped only to the report/block feature.

---

## Business Model

No monetization in MVP. The platform charges no fees to either party and carries no ads. Every infrastructure component runs on a genuinely free tier with no card on file, so there is no cost pressure to monetize during the capstone period.

Post-capstone (forward-looking only, not designed or built): if usage outgrew free tiers, plausible future paths include an optional paid "verified student" badge (light identity check, e.g., SheerID) to address the trust gap named in Risks, or a small platform fee on sessions if payments were ever added. Neither is scoped, specced, or implied to be part of any near-term roadmap phase.

---

## Risks

- **No identity or age verification.** Eligibility is a self-attested checkbox only. This is the single largest trust gap in the product: an unverified adult and an unverified minor could match and end up on a video call together, since nothing prevents a false claim at signup. Mitigations are limited to the attestation checkbox and the Guidelines & Policy page; there is no technical enforcement.
- Per-account spam caps (5 open requests, chat rate limits) are not resistant to multi-accounting, since there's no identity verification preventing a bad actor from creating additional free accounts. Accepted as a capstone-scale risk, consistent with the broader eligibility gap above.
- **Report/block has no dedicated moderation team.** Enforcement depends on the developer manually reviewing a `reports` row and flipping `is_suspended` by hand; this works at capstone scale and would not scale past that without real moderation tooling or staff.
- **next-pwa maintenance risk.** Serwist is the named fallback if PWA behavior becomes unstable mid-build.
- **Video free-plan cap.** The Digital Samba free plan gives 10,000 participation minutes a month, roughly 165 thirty-minute two-person sessions. Past that, further video calls will fail to start until the quota resets. Digital Samba branding is visible on the free plan. Accepted as low-probability at capstone demo scale.
- **Open, cross-institution reach without a gatekeeper.** The self-attestation checkbox and reporting flow are the only mitigations against users well outside the intended demographic.
- **Timezone correctness** depends entirely on correct client-side detection. A misreporting browser will show a wrong local time even though the stored UTC value is correct.
- The claim race condition and duplicate-booking protection are closed by the `bookings.request_id` unique constraint at the database layer. Any future migration touching `bookings` should explicitly re-verify this constraint remains in place.

**FIX APPLIED:** Added the multi-accounting risk. Removed the now-inaccurate implication that no-show tracking and suspension enforcement were already fully solved — both are now backed by real mechanisms described above, so the risk framing was updated to match.

---

## Success Metrics

Since there is no live analytics tool wired into MVP, these are defined conceptually, to be computed via a simple Supabase SQL query ahead of a capstone demo, not tracked automatically. These metrics measure operational health and reputation signals, not verified learning outcomes: the star rating is a proxy for session quality, not a direct measurement of whether the seeker's understanding actually improved.

- **Time-to-match:** median time between `requests.created_at` and the `claim_request` transaction succeeding, for requests claimed before expiring.
- **Request fulfillment rate:** percentage of requests reaching `status = 'claimed'` before `status = 'expired'`.
- **Session completion rate:** percentage of bookings reaching `status = 'completed'` versus cancelled or `no_show`.
- **Two-sided rating participation:** percentage of completed bookings where both participants submitted a rating.
- **Average rating:** mean of `profiles.avg_rating` across all rated users, as a rough proxy for session quality, not a learning-outcome measure.
- **Report rate:** number of `reports` rows, regardless of whether `booking_id` is set, per 100 completed bookings in the same period, acknowledging some reports originate from profile views with no associated booking.

**FIX APPLIED:** Added the operational-proxy caveat up front. Fixed the report-rate metric so its numerator (all reports) isn't silently mismatched against a denominator (completed bookings) that excludes profile-originated reports. Session completion rate now cleanly resolves against the real `no_show` status instead of an inferred one.

---

## Assumptions

- Users are college/university students, 18+, enforced only by a self-attestation checkbox at signup, not by verification.
- Platform is open across any school or institution, not restricted to one campus.
- `.edu` email verification is not enforced; any email or Google sign-in is accepted.
- Profile includes an optional, self-reported, unverified "school/institution" text field.
- Subject tags are user-generated, with autocomplete against existing tags and normalization on save to prevent duplicates.
- Ratings are aggregated and shown publicly on a user's profile.
- Overlapping bookings for the same tutor slot are blocked at the data layer via the `availability_slots.is_booked` flag and the `bookings.request_id` unique constraint.
- Unclaimed requests auto-expire after 7 days; the requester can repost.
- Bookings can be rescheduled up to 2 times before requiring cancellation and repost, with in-app notification to the other party on each reschedule. A booking still `confirmed` more than 1 hour past its scheduled end is automatically set to `no_show` by a scheduled Edge Function; this is the only mechanism that sets that status.
- Reports and blocks are routed to a single support contact (the developer) for manual review. Suspension (`is_suspended`) is set manually via the Supabase table editor but enforced immediately at the database layer via RLS, not on session refresh.
- The claim flow checks suspension and block status before allowing a claim, in addition to the atomic status/uniqueness protections against duplicate bookings.
- A Guidelines & Policy page exists, must be acknowledged (checkbox) at signup, and includes a short plain-language data statement.
- Chat is text-only, rate-limited to prevent spam, and remains readable but not writable after a booking is completed or cancelled.
- Notifications are in-app only, and include an alert when a new request matches a user's tutor subjects, not just reactive events tied to actions the user already took.
- Single production environment on Vercel, no separate staging environment, given solo-dev scope.
- The business model is: no monetization in the MVP, with only a descriptive, non-binding note on post-capstone possibilities.
- Per-account spam caps are a partial mitigation only; they do not prevent multi-accounting, given the lack of identity verification.

**FIX APPLIED:** Corrected the no-show and suspension-enforcement assumptions to match the mechanisms actually specified above, and added the new claim-safety and notification assumptions.

---

## Phased Roadmap

**Phase 1 — Foundation**
Auth (email + Google), eligibility/onboarding gate, profile CRUD, subject tagging with autocomplete/normalization, Guidelines & Policy page.

**Phase 2 — Core Loop**
Post request, subject-match notification trigger, browse/search requests, atomic claim flow with suspension/block checks, booking creation, availability template + nightly materialization job.

**Phase 3 — Session Delivery**
In-app chat (with rate limiting and post-completion read-only state), video integration, booking confirmation screen with dual-timezone display, reschedule flow with cap and notifications.

**Phase 4 — Trust and Feedback**
Two-sided rating and profile aggregation, report/block flow, RLS-based suspension enforcement, hourly no-show sweep job, in-app notifications.

**Phase 5 — Polish and Demo Readiness**
PWA/offline shell hardening, cross-device QA, waking the Supabase project ahead of any demo (7-day auto-pause on the free tier), optional Sentry wiring, Capacitor wrap exploration (stretch, not required for capstone submission).

**FIX APPLIED:** Moved the subject-match notification trigger into Phase 2, and the RLS suspension rework plus the no-show sweep job into Phase 4, so both new requirements have a defined build slot rather than floating outside the roadmap.

---

## Open Questions

1. What is the capstone deadline, and how many weeks are available to build? This directly determines whether all five phases above are achievable or whether Phase 5 (and parts of Phase 4) should be cut to a stretch goal.
2. **Resolved (Dave, 2026-12-09): option (b), cut off 1 hour before `scheduled_start_utc`.** How close to the session start time should a reschedule still be allowed? Options: (a) anytime up to `scheduled_start_utc`, (b) cut off 1 hour before, (c) cut off 24 hours before with a shorter, undefined "emergency reschedule" exception.
3. Should a booking auto-flagged `no_show` eventually restrict a user's account if it happens repeatedly, even without a broader automated penalty system, or is the status alone sufficient for MVP?
4. Should any lightweight eligibility signal be added post-capstone — a school email as a soft, optional prompt rather than a hard gate, or matching a self-reported school name against a known list — given the trust gap named in Risks? Not required for MVP; forward-looking only.

No new open questions were added during this review. Every issue found was resolvable as a direct correction rather than something requiring Dave's judgment call.
