# PRD amendments — paste into docs/PRD.md (Dave's decisions, 2026-12-01)

Paste each item under the section named. They match AGENTS.md rules R-01 to R-06.

**§6 Matching / Claim Flow** (R-01)
- The booking row created by `claim_request` has `scheduled_start_utc` and `scheduled_end_utc` set to NULL (both columns nullable) and `status = 'confirmed'`. NULL times mean the booking is waiting for a time. The requester then books a slot on `/requests/[id]/book`.

**§7 Scheduling and Booking** (R-01)
- `/requests/[id]/book` is built in Phase 2. Booking a slot writes the scheduled times and triggers Daily room creation (§9).

**§9 Embedded Video Call** (R-01, R-06)
- The Daily.co room is created when the slot is booked, not when the request is claimed.
- A database function `complete_booking(booking_id)` sets `status = 'completed'`. Only a participant can call it, only after `scheduled_start_utc`, and only while `status = 'confirmed'`. The client calls it when a participant leaves the call, then shows the rating modal. A dropped connection therefore counts as completed (accepted).

**New: cancel flows** (R-02), add under §6 or §13
- Either participant can cancel a booking through `cancel_booking(booking_id)` while it is `confirmed` and either before `scheduled_start_utc` or unscheduled. This sets `status = 'cancelled'`, frees the slot, notifies the other participant (`type = 'booking_cancelled'`) and makes chat read-only. The request stays `claimed`; the requester reposts.
- A requester can cancel their own `open` request (`status = 'cancelled'`). A `claimed` request is cancelled only through its booking.

**§1 Signup, Auth, and Eligibility Gate** (R-04)
- Routes exempt from the eligibility redirect: `/signup`, `/login`, `/onboarding/*`, `/guidelines`, `/auth/callback`. `/guidelines` is readable signed out.

**Technical Requirements — Backend** (R-03)
- Scheduled Edge Functions run from Supabase `pg_cron` with `pg_net`. Vercel Cron is not used (Hobby allows once per day only).

**§15 Notifications** (R-02, R-05)
- Add trigger event: booking cancelled.
- Remove trigger event: account suspended. The §12 suspended screen is the notice.
