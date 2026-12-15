# Database Schema — PeerConnect

**Scope:** Supabase Postgres: migrations, tables, constraints, row-level security (RLS), database functions, triggers, Realtime, scheduled jobs, and the tests for them.
**Read before:** writing a migration, an RLS policy, a database function or trigger, an Edge Function that touches a table, or any code that reads or writes a table.
**Authority:** This file adds detail to AGENTS.md L-10 to L-14, N-04 to N-16 and B-02. AGENTS.md wins on any conflict. The PRD wins on WHAT: table names, column names and enum values are the PRD's. Stop and ask on a conflict (AGENTS.md U-01). Rule IDs here start with `DB-`.

**Two tiers.** **Laws** fail the task if broken, even when the code runs. **Style** is fixed in review.

---

## Laws

### Row-level security

- **DB-01.** The migration that creates a table also enables RLS on it and creates its policies. Never commit a table, even for one commit, with RLS off or without policies. (AGENTS.md N-05)
- **DB-02.** Write one policy per command (`SELECT`, `INSERT`, `UPDATE`, `DELETE`), each `TO authenticated`. Never grant anything to `anon`: the anon key is public. Name each policy `<table>_<command>_<actor>`, for example `bookings_select_participant`.
- **DB-03.** Every `UPDATE` policy has both `USING` and `WITH CHECK`. Every `INSERT` policy has a `WITH CHECK` that pins the identity column to `auth.uid()` (`requester_id`, `sender_id`, `rater_id`, `reporter_id`, `blocker_id`). Without `WITH CHECK`, a user can update a row so it points at someone else. (SEC-02)
- **DB-04.** Every policy also requires the acting user's `is_suspended = false`, through the shared helper from AGENTS.md N-05. Test it: a suspended user's read and write on every table is denied.
- **DB-05.** Clients may write directly **only** the things in this table. Everything else changes only through a database function (DB-08) or a scheduled job. Do not add a policy outside this table.

  | Table | Direct client writes |
  |---|---|
  | `profiles` | `UPDATE` own row: `full_name`, `school_name`, `bio`, `age_eligibility_confirmed`, `timezone` |
  | `subjects` | `INSERT` (after the normalization check, N-21) |
  | `user_subjects` | `INSERT` and `DELETE` own rows (PRD §2 lets users edit their lists) |
  | `requests` | `INSERT` own row. `UPDATE` own row only from `open` to `cancelled` (R-02) |
  | `request_subjects` | `INSERT` for own request |
  | `availability_templates` | `INSERT`, `UPDATE`, `DELETE` own rows (PRD §7) |
  | `notifications` | `UPDATE` own row's `read_at` only |
  | `messages` | `INSERT` as a participant of a booking that is not `completed` or `cancelled` (N-12). `UPDATE` of `read_at` only, on messages the other participant sent |
  | `ratings` | `INSERT` as a participant (N-14) |
  | `reports` | `INSERT` own row |
  | `blocks` | `INSERT` and `DELETE` own row (R-12) |
  | `bookings`, `availability_slots` | **None.** Functions and jobs only |

- **DB-06.** There is no `DELETE` policy on any table except `user_subjects`, `availability_templates` and `blocks` (R-12). The PRD defines no other deletion. Rows leave through status changes. If a task seems to need another delete, stop and ask.
- **DB-07.** `availability_slots` are readable only by their tutor and by the requester of a booking with that tutor. Never let a user list every tutor's schedule. (set by this file)

### Column protection

- **DB-08.** To protect `is_suspended`, `avg_rating`, `rating_count` and `policy_accepted_at`, revoke the table-level `UPDATE` on `profiles` from `authenticated`, then grant `UPDATE` on the allowed columns only (see DB-05). Revoking one column while a table-level grant remains does nothing. A pgTAP test must prove that a client `UPDATE` of each protected column fails. (AGENTS.md N-04)
- **DB-09.** `policy_accepted_at` is set by a trigger with `now()` when `age_eligibility_confirmed` first becomes true. Reject any client-supplied value. `age_eligibility_confirmed` may only move from false to true.
- **DB-10.** Never show or return another user's `is_suspended`, `age_eligibility_confirmed` or `policy_accepted_at`. A public profile shows only `id`, `full_name`, `school_name`, `bio`, `avg_rating` and `rating_count`.

### Functions and jobs

- **DB-11.** These changes happen only inside one database function each, in one transaction, with the caller taken from `auth.uid()`. The names are set by this file and are listed in AGENTS.md L-14.
  - `claim_request(request_id, tutor_id)`: PRD §6 and AGENTS.md N-07. It also rejects a tutor who is the requester.
  - `book_slot(booking_id, slot_id)`: caller must be the booking's requester. The booking must be `confirmed` and unscheduled. The slot must belong to the booking's tutor, be unbooked and be in the future. Use the atomic `UPDATE ... WHERE is_booked = false RETURNING id` (N-09), write both times, and notify.
  - `reschedule_booking(booking_id, new_slot_id)`: either participant. Check `reschedule_count < 2` and `now() <= scheduled_start_utc - interval '1 hour'` (R-09). Book the new slot atomically, release the old one, increment the count, and notify the other party (N-16).
  - `cancel_booking(booking_id)` and `complete_booking(booking_id)`: exactly as R-02 and R-06 say.
- **DB-12.** Every `SECURITY DEFINER` function sets `search_path` (for example `SET search_path = public, pg_temp`), uses schema-qualified names, and has its execute right set on purpose: `REVOKE EXECUTE ... FROM PUBLIC, anon;` then `GRANT EXECUTE ... TO authenticated;`. Postgres grants new functions to `PUBLIC` by default. Functions meant for the scheduler or an Edge Function are granted to `service_role` only.
- **DB-13.** Room creation must not depend on the browser surviving. In Phase 3, trigger `create-video-room` from the database (`pg_net`) after `book_slot` writes the times and `daily_room_url` is still NULL. Dave confirmed this approach on 2026-12-09 (`docs/QUESTIONS.md`).
- **DB-14.** Enable only these extensions: `pg_cron` and `pg_net` (R-03), plus `pgtap` for local tests. Any other extension needs Dave's approval.

### Realtime

- **DB-15.** Add only `messages` to the `supabase_realtime` publication. Adding any other table needs Dave's approval. (PRD Tech; AGENTS.md N-06)

### Data shape (set by this file)

- **DB-16.** Types:
  - Primary keys are `uuid` with `DEFAULT gen_random_uuid()`. `profiles.id` is `auth.users.id`.
  - Every instant (`*_utc`, `created_at`, `expires_at`, `read_at`) is `timestamptz`.
  - `availability_templates.local_start_time` and `local_end_time` are `time` (wall-clock). `timezone` is an IANA name such as `America/Chicago`.
  - `availability_templates.day_of_week` is `smallint`, `CHECK (day_of_week BETWEEN 0 AND 6)`, with 0 = Sunday. This matches Postgres `extract(dow ...)` and JavaScript `getDay()`. Never use another convention.
  - `requests.preferred_times` is a `jsonb` array of objects `{"start": "<ISO-8601 UTC>", "end": "<ISO-8601 UTC>"}`. Add a `CHECK` that it is an array of at most 10 items.
  - The four enums are Postgres `ENUM` types named `user_subject_role`, `request_status`, `booking_status`, `report_status`, with the values from AGENTS.md L-11.
- **DB-17.** Constraints:
  - `bookings`: `requester_id <> tutor_id`. `scheduled_start_utc` and `scheduled_end_utc` are both NULL or both set (R-01), and `scheduled_end_utc > scheduled_start_utc`. `reschedule_count BETWEEN 0 AND 2`.
  - `requests.expires_at` defaults to `created_at + interval '7 days'`.
  - Every free-text column has a length `CHECK` and cannot be blank after trimming. Caps: `full_name` 100, `school_name` 100, `bio` 500 (PRD), `requests.description` 2000, `messages.content` 1000, `ratings.comment` 1000, `reports.reason` 1000. Each cap protects the 500 MB free database.
  - `notifications.type` is `text` with a `CHECK` limited to: `matching_request`, `request_claimed`, `booking_scheduled`, `booking_rescheduled`, `booking_cancelled`, `new_message`, `rating_received`. There is no `account_suspended` type (R-05).
  - `notifications.created_at` is `timestamptz not null default now()` (R-14).
  - `notifications.payload` holds ids and nothing else (`{"request_id": "..."}`). Never message text, names or emails.
- **DB-18.** Declare `ON DELETE` on every foreign key. Never leave the default. Use `CASCADE` for children of `profiles`, `requests` and `bookings`. Use `RESTRICT` for `ratings` and `reports`, so reputation and moderation evidence is never erased by a cascade.

### Tests

- **DB-19.** Every never-rule that lives in the database has a pgTAP test in `supabase/tests/` before the task is done (AGENTS.md D-03). A test that is deleted, skipped or weakened to pass fails the task (AGENTS.md U-03).

---

## Style

- **DB-S01.** Migration file names: `YYYYMMDDHHMMSS_<verb>_<noun>.sql`, for example `20261201101500_create_requests.sql`. One concern per file. The first lines are a comment naming the PRD section (AGENTS.md C-09).
- **DB-S02.** Index every foreign key, and every column a policy or hot query filters on. Likely ones: `requests (status, created_at)`, `user_subjects (subject_id, role)`, `availability_slots (tutor_id, start_utc) WHERE NOT is_booked`, `messages (booking_id, created_at)`, `notifications (user_id, read_at)`, `bookings (tutor_id)` and `bookings (requester_id)`.
- **DB-S03.** Recalculate `avg_rating` and `rating_count` from the `ratings` table, not by incremental arithmetic. Round `avg_rating` to 2 decimals.
- **DB-S04.** Prefer plain SQL over PL/pgSQL where it does the job. Comment why, not what.
- **DB-S05.** `seed.sql` uses obviously fake people and fake emails and never contains real data.
- **DB-S06.** Regenerate `src/types/database.types.ts` after every migration and commit it with that migration.
