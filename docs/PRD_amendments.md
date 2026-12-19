# PRD amendments — paste into docs/PRD.md (Dave's decisions, 2026-12-01)

Paste each item under the section named. They match AGENTS.md rules R-01 to R-06.

**§6 Matching / Claim Flow** (R-01)
- The booking row created by `claim_request` has `scheduled_start_utc` and `scheduled_end_utc` set to NULL (both columns nullable) and `status = 'confirmed'`. NULL times mean the booking is waiting for a time. The requester then books a slot on `/requests/[id]/book`.

**§7 Scheduling and Booking** (R-01)
- `/requests/[id]/book` is built in Phase 2. Booking a slot writes the scheduled times and triggers video room creation (§9).

**§9 Embedded Video Call** (R-01, R-06)
- The video room is created when the slot is booked, not when the request is claimed.
- A database function `complete_booking(booking_id)` sets `status = 'completed'`. Only a participant can call it, only after `scheduled_start_utc`, and only while `status = 'confirmed'`. The client calls it when a participant leaves the call, then shows the rating modal. A dropped connection therefore counts as completed (accepted).

**New: cancel flows** (R-02), add under §6 or §13
- Either participant can cancel a booking through `cancel_booking(booking_id)` while it is `confirmed` and either before `scheduled_start_utc` or unscheduled. This sets `status = 'cancelled'`, frees the slot, notifies the other participant (`type = 'booking_cancelled'`) and makes chat read-only. The request stays `claimed`; the requester reposts.
- A requester can cancel their own `open` request (`status = 'cancelled'`). A `claimed` request is cancelled only through its booking.

**§1 Signup, Auth, and Eligibility Gate** (R-04, R-08)
- Routes exempt from the eligibility gate: `/signup`, `/login`, `/guidelines`, `/auth/callback`. `/guidelines` is readable signed out.
- Replace the `/onboarding/eligibility` page and redirect with a blocking eligibility modal (R-08). A signed-in user who has not confirmed eligibility sees the modal, with the same two required checkboxes, on whatever gated screen they open first. The server blocks the screen behind it: nothing of that screen is sent until both are confirmed. Submitting still writes `profiles.age_eligibility_confirmed = true` and `profiles.policy_accepted_at = now()`.

**Technical Requirements — Backend** (R-03)
- Scheduled Edge Functions run from Supabase `pg_cron` with `pg_net`. Vercel Cron is not used (Hobby allows once per day only).

**§15 Notifications** (R-02, R-05)
- Add trigger event: booking cancelled.
- Remove trigger event: account suspended. The §12 suspended screen is the notice.

**§7 Scheduling and Booking** (Dave, 2026-12-06)
- `profiles.timezone` (text, nullable) holds the user's time zone, taken from their browser or from the hours they save. Only the two participants of a booking can read it, through `get_booking_zones`, so `/bookings/[id]` can show the session in both local times. If it is not set, that person's time is shown in UTC and marked as not shared yet.

**§15 Notifications** (Dave, 2026-12-06)
- Add trigger event: `booking_scheduled`. When the requester books a time, the tutor gets an in-app notification holding the booking id.

**§7 Scheduling and Booking: Sessions list** (R-11, Dave, 2026-12-10)
- Add the screen `/bookings` ("Sessions" in the nav). It lists the viewer's bookings, as tutor or requester, in two sections: Upcoming and Past. Each card shows the other person, the subject, the time in the viewer's zone, the status, and the reschedule state ("N reschedules left" with a Reschedule action, or "No reschedules left" once the limit is used). Reason: a tutor had no way back to a claimed booking.

**§7 Scheduling and Booking: Sessions list** (Dave, 2026-12-16)
- The Upcoming and Past sections on `/bookings` collapse and show their count. Upcoming starts open, Past starts closed. A count that hits the list cap shows a plus (for example `25+`). The open or closed choice is kept in memory while the app stays open, moves with the person between pages and resets on a full reload. Reason: a long Past list pushed everything else off the screen.

**§8 Chat: chat list** (Dave, 2026-12-16)
- `/chat` splits into two collapsible groups, each with a count: Active (the booking is `confirmed`) and Closed (the booking is `completed`, `cancelled` or `no_show`). Active starts open, Closed starts closed. A Closed chat opens read-only, matching the database rule that only a `confirmed` booking takes messages. A `no_show` chat counts as Closed.

**§5 Browse / own requests** (Dave, 2026-12-16)
- "Your requests" on `/requests` shows the viewer's `open` requests and their `claimed` requests whose booking is still `confirmed`. A request whose booking is `completed`, `cancelled` or `no_show` no longer shows there; its session is in the Sessions Past list. The section collapses and shows its count (`10+` when the merged list is full).

**§11 Ratings / §15 Notifications** (Dave, 2026-12-16)
- Ratings stay blind. A `rating_received` notification opens the viewer's own profile (aggregate average and count only), not the session, so the other person's individual rating is never shown to the viewer.
