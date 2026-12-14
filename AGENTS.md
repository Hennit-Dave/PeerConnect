# AGENTS.md — PeerConnect

Read this whole file before every task. It tells you **how to behave**. The PRD tells you **what to build**.

## How to read this file

- **Precedence.** `docs/PRD.md` wins on WHAT to build. This file wins on HOW to build it. If the two conflict, or the PRD is silent on something you need, stop and follow section 7. Do not pick a side yourself.
- **Dave's decisions.** Section 7 holds decisions Dave made to fill gaps in the PRD (`R-01` to `R-06`). They fill gaps only. They never override PRD text. Until `docs/PRD.md` carries them, they stand on their own.
- **Rule IDs.** Every rule has an ID: `P-` project, `L-` locked, `N-` never, `B-` arrangement, `C-` code, `D-` done, `U-` unsure, `R-` Dave's decisions. The rules files use `CS-`, `DB-`, `DS-`, `GIT-`, `SEC-` and `UP-`. Cite IDs in commit messages and in your end-of-task report.
- **PRD references.** `PRD §N` means Functional Requirement N. `PRD Tech` means the Technical Requirements section. `PRD Risks`, `PRD Assumptions` and `PRD Roadmap` mean those sections.
- **Names are verbatim.** Use table, column, enum, route and function names exactly as the PRD spells them. Do not rename, pluralize or "tidy" them.
- **One entry file.** `AGENTS.md` is the only file that sets rules. Detail lives in `.agents/rules/*.md`, listed in the table below. Those files add detail and never override this one. Tool-specific files (`CLAUDE.md`, `.cursor/rules`, `.agent/`, and similar) contain only a pointer. `CLAUDE.md` is the single line `@AGENTS.md`. Any other tool file is the single line `Follow /AGENTS.md.` Whatever agent or tool you are (Cursor, Claude Code, Codex, opencode, Antigravity, Xcode, or a chat window), you follow this file and the rules files below.
- **Rules files.** Not every agent loads `.agents/rules/` on its own, so this table is the loader. Before a task that touches an area below, open that file and read it in full. If you cannot open a file, stop and say so. Never guess what it says. Name every rules file you read in the end-of-task report. Each rules file has **Laws**, which carry the same weight as section 3 (breaking one fails the task), and **Style**, which does not.

  | File | Rule prefix | Read before |
  |---|---|---|
  | `.agents/rules/coding-standards.md` | `CS-` | writing or changing any code in `src/` or `supabase/functions/` |
  | `.agents/rules/database-schema.md` | `DB-` | any migration, RLS policy, database function, trigger, or code that reads or writes a table |
  | `.agents/rules/design-system-rule.md` | `DS-` | any screen, `src/components/ui/` component, Tailwind setup, or interface text |
  | `.agents/rules/git-conventions.md` | `GIT-` | your first commit or branch in a session, and any git command that changes history |
  | `.agents/rules/security.md` | `SEC-` | auth, sessions, Edge Functions, forms or user-written text, `next.config`, middleware, environment variables, the video provider, or any new personal data |
  | `.agents/rules/uploads-and-storage.md` | `UP-` | any file input, image, attachment, avatar, recording, storage, static asset, font, script or embed |

  If a rules file conflicts with this file, this file wins. If it conflicts with the PRD on WHAT to build, the PRD wins. Stop and ask (U-01).
- **Skills.** A skill teaches HOW to do one task that repeats, in numbered steps. A skill holds no rules of its own. Not every agent loads `.agents/skills/` on its own, so this table is the loader. Before a task of a kind below, open that skill's `SKILL.md` and follow its steps in order. If you cannot open one, stop and say so. Name every skill you used in the end-of-task report. If a skill step conflicts with this file or a rules file, this file wins. Stop and ask (U-01).

  | Skill | Load when |
  |---|---|
  | `.agents/skills/db-add-table/SKILL.md` | you create a table, a migration, an enum, an RLS policy, a grant or an index |
  | `.agents/skills/db-rule-function/SKILL.md` | you write a database function or trigger that enforces a never-rule |
  | `.agents/skills/pgtap-rule-test/SKILL.md` | you write or run a test that proves a database rule |
  | `.agents/skills/edge-function-job/SKILL.md` | you build an Edge Function or a `pg_cron` schedule |
  | `.agents/skills/build-ui/SKILL.md` | you build or change a screen or a shared component |
  | `.agents/skills/task-closeout/SKILL.md` | you finish any task: checks, scan, commit and report |
- **Rules marked "set by this file"** are not in the PRD. This file adds them. Treat them as binding like every other rule.

**Current phase: 4**

Only Dave edits the line above. Never change it yourself.

---

## 1. What is this project?

PeerConnect is a peer-to-peer academic tutoring web app (Next.js PWA, wrapped for iOS and Android later with Capacitor). It is for college and university students aged 18 or older, at any school. There is one account type. Each user chooses, subject by subject, whether they are seeking help or offering to tutor.

The flow is fixed: a student posts a help request → matching tutors are notified → one tutor claims it, which creates a booking → the two coordinate in in-app chat → they meet on an embedded video call (Digital Samba, R-10) → they rate each other.

- **Version being built:** the MVP only, as defined by the five phases in the PRD roadmap. Solo developer (Dave). Capstone project. $0 budget. No credit card on file anywhere.
- **Source of truth:** `docs/PRD.md` (from `PeerConnect_PRD_Revised`). If any other document, chat message or your own memory disagrees with it, the PRD wins on WHAT.
- **No school involvement.** There is no school administration, roster, LMS or `.edu` check.
- **Eligibility is self-attested, not verified** (PRD §1, PRD Risks).

### Phases

| Phase | Name | Build only these PRD parts |
|---|---|---|
| 1 | Foundation | §1 auth and eligibility gate, §2 profile and subject tagging, §14 Guidelines page, plus the signed-out landing page at `/` (R-07) |
| 2 | Core Loop | §3 post request, §4 subject-match notification, §5 browse, §6 claim flow, booking creation, availability template (`/availability`) and nightly materialization job, the slot-booking screen `/requests/[id]/book` (R-01), and request cancel plus the `cancel_booking` function (R-02) |
| 3 | Session Delivery | §8 chat, §9 video (including `create-video-room`, wired to slot booking, and `complete_booking`), §7 booking confirmation screen with dual-timezone display and the booking cancel button, the Sessions list `/bookings` (R-11), §13 reschedule |
| 4 | Trust and Feedback | §11 ratings, §12 report/block and suspension screen, §10 no-show sweep, §15 `/notifications` screen |
| 5 | Polish and Demo | PWA hardening, cross-device QA, wake the Supabase project before a demo, optional Sentry, Capacitor (stretch) |

- **P-01.** Build only the phase named in **Current phase**. Do not start, stub or scaffold later-phase work. That means no empty routes, no placeholder tables, no columns the PRD does not define and no unused helper code. Creating a table with all of its PRD columns at once is not building ahead (L-10).
- **P-02.** Add a table in the phase that first needs it:
  - Phase 1: `profiles`, `subjects`, `user_subjects`.
  - Phase 2: `requests`, `request_subjects`, `notifications`, `blocks`, `availability_templates`, `availability_slots`, `bookings`. `blocks` arrives in Phase 2 because §4, §5 and §6 read it. Its UI arrives in Phase 4.
  - Phase 3: `messages`.
  - Phase 4: `ratings`, `reports`.
  - **Cross-cutting rules apply from the very first migration** (N-05), not from the phase named in the roadmap.
- **P-03.** Write `notifications` rows in the phase that builds the event (for example `matching_request` in Phase 2). Build the bell and the `/notifications` screen in Phase 4.
- **P-04.** Configure `next-pwa` when you scaffold the app in Phase 1. Phase 5 hardens it.

---

## 2. What is locked?

**L-00.** Everything in this section is final. Never change, swap, upgrade across a major version, "improve" or add alternatives to any of it. Only Dave can unlock an item, in writing, in this conversation.

### Stack

| Area | Locked choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript, `strict` on (set by this file) |
| PWA | `next-pwa` (service worker and offline shell) |
| Styling | Tailwind CSS, driven by the design tokens in `docs/design/` |
| Icons | `lucide-react` (Lucide), one import per icon path. Approved by Dave on 2026-12-08. No second icon set. |
| Local UI state | Zustand |
| Server state | TanStack Query, for every Supabase fetch |
| Backend | Supabase: Postgres, Auth (email/password and Google OAuth), Realtime, Edge Functions |
| Video | Digital Samba Embedded free plan, iframe embed, one room per booking, created server-side (R-10, replaced Daily.co) |
| Scheduling UI | `react-day-picker`. Timezones through the browser Intl API only. All stored times are UTC. |
| Scheduler | Supabase `pg_cron` with `pg_net`, calling the Edge Functions (R-03) |
| Hosting | Vercel Hobby, single production environment, no staging |
| Native wrapper | Capacitor, Phase 5 stretch only |
| Error tracking | Sentry free tier, optional, Phase 5 only, only if Dave says so |
| Runtime and packages | Node.js Active LTS, npm (set by this file) |
| Lint and format | ESLint and Prettier (set by this file) |
| Database tests | pgTAP through the Supabase CLI (set by this file) |

- **L-01.** Do not replace `next-pwa` with Serwist. Serwist is the named fallback (PRD Tech). Use it only if `next-pwa` fails to build with the installed Next.js version. In that case stop, report the exact error, and wait for Dave's approval.
- **L-02.** These are ruled out. Never add, suggest as a swap, or install them:
  - Firebase, because Storage and Functions need the paid Blaze plan.
  - Expo and React Native.
  - Any payment provider.
  - Push, email or SMS delivery for notifications.
  - Vercel Cron. Hobby allows once per day only (R-03).
  - Any paid service, any service that needs a credit card, and any service outside the locked list.
- **L-03.** Do not add a UI component library (shadcn, MUI, Chakra and similar). Build components with Tailwind and the tokens. (set by this file)
- **L-04.** Do not add a runtime dependency that is not in the locked stack without Dave's approval. Ask first with the section 7 question format. Dev-only tooling for lint, types and tests is allowed. So are the official client packages of a locked tool (for example `@supabase/supabase-js`, `@supabase/ssr`, `@tanstack/react-query`, `@digitalsamba/embedded-sdk`). (set by this file)

### Database design

- **L-10.** The schema is the one the PRD defines. Exactly 13 tables, no others: `profiles`, `subjects`, `user_subjects`, `requests`, `request_subjects`, `notifications`, `availability_templates`, `availability_slots`, `bookings`, `messages`, `ratings`, `reports`, `blocks`. Use the PRD's column names, types, defaults and nullability. Do not add, remove, rename or retype a table or column without Dave's approval.
- **L-11.** These enum values are final. Do not add values:
  - `user_subjects.role`: `tutor`, `seeking`
  - `requests.status`: `open`, `claimed`, `expired`, `cancelled`
  - `bookings.status`: `confirmed`, `completed`, `cancelled`, `no_show`
  - `reports.status`: `open`, `reviewed`, `actioned`
- **L-12.** Schema changes are SQL migration files in `supabase/migrations/` only, never edits made in the dashboard. Never edit a migration that is already committed. Add a new one. (set by this file)
- **L-13.** These constraints are final. Never drop or weaken them. Re-verify them in any migration that touches their table (PRD Risks):
  - `bookings.request_id` UNIQUE
  - `subjects.normalized_name` UNIQUE
  - `ratings` UNIQUE on (`booking_id`, `rater_id`)
  - `blocks` UNIQUE on (`blocker_id`, `blocked_id`)
- **L-14.** These server-side units are locked. Build them as database functions or Supabase Edge Functions as named. Do not replace them with Next.js code. The function names are set by this file.
  - Postgres function `claim_request(request_id, tutor_id)` (PRD §6)
  - Postgres function `create_request(description, preferred_times, subject_ids)` (PRD §3, §4). It is the only way to create a request, and it sends the matching notifications by calling the private function `private.notify_matching_tutors`. Dave approved both on 2026-12-03: the database option replaces the `notify-matching-tutors` Edge Function (PRD §4 allows a trigger or an Edge Function).
  - Postgres functions `cancel_booking(booking_id)` (R-02) and `complete_booking(booking_id)` (R-06)
  - Postgres functions `book_slot(booking_id, slot_id)` and `reschedule_booking(booking_id, new_slot_id)`, because N-09 and N-16 need one transaction each (details in `.agents/rules/database-schema.md` DB-11)
  - Edge Functions: `materialize-availability` (nightly, §7), `expire-requests` (daily, §3), `sweep-no-shows` (hourly, §10), `create-video-room` (§9), `limit-chat-rate` (§8, a database trigger is allowed), `notify-report` (§12)
  - The triggers and helper functions that the never-rules in section 3 require are allowed. So is the trigger that creates a `profiles` row for each new auth user. They are not new features.

### Design system

- **L-20.** Every colour, font, size, space, radius and shadow comes from the tokens in `docs/design/`. `DESIGN.md` is the source. `docs/design/tokens/` holds the generated files (`tokens.json` and `peerconnect-tokens.css`). Never hand-edit a generated file. If a token must change, Dave changes `DESIGN.md` and runs `npm run tokens`. Never hardcode a hex value, pixel value or font name in a component. If a token is missing, stop and ask (section 7).
- **L-21.** Coral and red fills take dark text (`#111827`). Never put white text on them (WCAG AA).
- **L-22.** There is no dark theme. Do not build one.
- **L-23.** uxkin references are for **layout and flow only**. Tokens always win. Never copy a reference's colours, fonts, logos or copy. Before you build or restyle a screen in the table below, fetch its reference with the uxkin tools: `find_ui_references` for app screens, `get_journey` for a full flow, `find_ui_materials` for a website design system. If Dave has a uxkin collection, check `list_collections` and `get_collection` first and prefer it. Do not invent a reference you did not fetch. If uxkin is unavailable or returns nothing useful, build from the PRD and the tokens, and say so in the report.

  | Screen or element | Reference to look up |
  |---|---|
  | Tutor card, stat strip, request list item | Preply |
  | Subject filter and subject tags | Preply subject grid |
  | `/availability` and `/requests/[id]/book` | Calendly booking widget |
  | Status badges (request and booking status) | Dub |
  | Chat input | Attio |
  | Chat after a match | Tinder, "Writing message after match" journey |
  | Sessions list (`/bookings`) | Mobbin screens in Dave's collection "PeerConnect – chat, booking and app shell": TheFork and Peerspace (phone), Lyssna and Calendly (web). Upcoming and Past sections, a card per session with its action |
  | Landing page (`/`) | `find_ui_materials` (website design systems), then `get_journey` for the sign-up flow |
  | `/login`, `/signup`, forgot and reset password views | Mobbin web screens in Dave's collection "PeerConnect – login, sign-up, reset password" (split layout with illustration, centred card, Google-first stack, reset flow); uxkin `get_journey` for the reset sequence |

- **L-24.** Use icons. Dave's standing rule (2026-12-09): UI you build or restyle uses Lucide icons (`lucide-react`, one import per icon path) wherever an icon helps people scan: nav items, buttons that act, status and empty states. Icons are decorative (`aria-hidden`) beside a text label, and an icon-only control has an accessible name and a 44 px target. Size and colour come from tokens (L-20). Do not retrofit untouched screens unless Dave asks.

### Tools

- **L-30.** Xcode and Capacitor are Phase 5 only. Before then, do not create `ios/` or `android/` folders and do not install any `@capacitor/*` package. Cursor, Antigravity and Xcode all follow this same file.

---

## 3. What must never happen?

**Breaking any rule in this section means the task has FAILED, even if the code runs, the build passes and the feature works.** Do not trade one of these off against speed, simplicity or a deadline. If you cannot finish a task without breaking one, stop and ask (section 7).

### Who may use the app

- **N-01.** Never let a signed-in user reach any screen outside `/login` and the other exempt routes in R-04 until `profiles.age_eligibility_confirmed = true` and `profiles.policy_accepted_at` is set. Enforce it in Next.js middleware (named `proxy` in newer Next.js versions), not in a client-side effect: for a gated route the proxy rewrites the request to the eligibility modal (R-08), so none of that screen's content is sent. Also require `age_eligibility_confirmed = true` in the write policies of `requests`, `bookings`, `messages`, `ratings`, `reports` and `blocks`. The exempt routes are listed in R-04. (PRD §1 as amended by R-08; the policy requirement is set by this file)
- **N-02.** Never add a `.edu` email check, a school-domain allow-list or any other identity check at any layer. (PRD §1, Assumptions)
- **N-03.** Never describe eligibility as "verified" anywhere: UI copy, code comments, variable names or docs. Call it "confirmed by you" or "self-attested". (PRD §1, Risks)
- **N-04.** Never let a client write `profiles.is_suspended`, `profiles.avg_rating` or `profiles.rating_count`. Restrict these with column-level privileges or a trigger. Only the developer (through the Supabase table editor) changes `is_suspended`, and only database triggers change the two rating fields. Set `policy_accepted_at` with the server's `now()`, never with a client-supplied value. (PRD §2, §11, §12)
- **N-05.** Never write a table without row-level security. Every RLS policy, on every table, includes the condition that the acting user's `is_suspended = false`. Do this from the first migration, not in Phase 4. Never disable RLS, never write `USING (true)` or `WITH CHECK (true)`, and never use the service-role key to get around a policy. Only the Edge Functions named in L-14 may use the service-role key, and only on the server. Write the `is_suspended` check once as a shared `SECURITY DEFINER` helper function with a fixed `search_path`, so policies on `profiles` do not recurse. If a policy hits recursion, fix the helper. Never turn RLS off to get past it. (PRD §12, Tech; the helper is set by this file)
- **N-06.** Never replicate a table over Realtime without RLS on it. Chat uses one channel per `booking_id`, and a non-participant must receive nothing. (PRD Tech)

### Who may do what

- **N-07.** Never claim a request any way other than the `claim_request(request_id, tutor_id)` function. Inside one transaction it must:
  1. Take the tutor from `auth.uid()` and reject any `tutor_id` that is not the caller.
  2. Raise an error if the tutor's `is_suspended` is true.
  3. Raise an error if a `blocks` row exists between tutor and requester in either direction.
  4. Raise an error if the tutor is the requester. Nobody claims their own request.
  5. Run `UPDATE requests SET status = 'claimed' WHERE id = $1 AND status = 'open' RETURNING id`.
  6. If zero rows come back, raise an error. If one row comes back, insert the `bookings` row in the same transaction.

  Never split these steps across client calls. Never check them in the UI only. If the function is `SECURITY DEFINER`, set its `search_path` explicitly. (PRD §6, Assumptions)
- **N-08.** Never filter blocked or suspended users on the client. Exclude them on the server, in the query, RLS or trigger:
  - `/requests` hides the viewer's own requests and every request from a user in a `blocks` row with the viewer, in either direction.
  - `private.notify_matching_tutors` skips the requester, anyone in a `blocks` row with the requester in either direction, and anyone with `is_suspended = true`.

  (PRD §4, §5)
- **N-09.** Never allow two bookings for one request or two bookings for one slot. Keep the UNIQUE constraint in L-13. Book a slot with a single atomic statement of the form `UPDATE availability_slots SET is_booked = true WHERE id = $1 AND is_booked = false RETURNING id`. Never read-then-write. (PRD §6, §7, Assumptions)
- **N-10.** Never set `bookings.status = 'no_show'` from any code except `sweep-no-shows`. It targets only bookings still `confirmed` whose `scheduled_end_utc` is more than 1 hour in the past. No user action, UI button or other job may set it. Never add an automated penalty for it. (PRD §10, Assumptions)
- **N-11.** Never let anyone but the two participants of a booking read or write its `messages`, read its `daily_room_url`, or read its individual `ratings` rows. Only the aggregate (`avg_rating`, `rating_count`) is public. (PRD §8, Tech; PRD Assumptions makes only aggregates public, and the participants-only rule for individual rows is set by this file)
- **N-12.** Never allow a chat message that breaks these rules, and enforce them in the database, not only by disabling the input:
  - The 21st message inside any trailing 60 seconds on one `booking_id` is rejected.
  - Text only. No files, images or link previews.
  - No inserts once `bookings.status` is `completed` or `cancelled`. Reads stay allowed.

  (PRD §8)
- **N-13.** Never rely on the disabled "Post a Request" button for the cap. A user may have at most 5 requests with `status = 'open'`. Enforce it in the database. Set `expires_at` to `created_at + 7 days`. (PRD §3; the database enforcement is set by this file)
- **N-14.** Never let a rating break these rules. Enforce them in the database:
  - `stars` is 1 to 5.
  - The rater is a participant of a `completed` booking.
  - The ratee is the other participant.
  - One rating per (`booking_id`, `rater_id`).
  - A trigger recalculates the ratee's `avg_rating` and `rating_count` on insert.

  (PRD §11; limiting ratings to `completed` bookings is set by this file, because the PRD only says the modal follows the call)
- **N-15.** Never let a call start early or on the client's clock. `/bookings/[id]/call` opens only when the server's `now() >= scheduled_start_utc - 10 minutes`. Never put the video provider's developer key in client code. Create the room only in `create-video-room`, one per booking. (PRD §9, Tech)
- **N-16.** Never allow more than 2 reschedules per booking, and never allow one less than 1 hour before `scheduled_start_utc` (R-09). Enforce `reschedule_count < 2` in the database. A reschedule releases the old `availability_slots` row, books the new one atomically (N-09), increments `reschedule_count`, and writes a notification to the other party. Use only the cut-off in R-09 and invent no other. (PRD §13)

### Privacy and data

- **N-17.** Never expose secrets. Never put the Supabase service-role key, the Digital Samba developer key or any webhook secret in client code or in a `NEXT_PUBLIC_*` variable. Never commit `.env*` files. Verify the sender of every incoming webhook before acting on it. (PRD Tech; webhook verification is set by this file)
- **N-18.** Never add analytics, tracking pixels, session recording, fingerprinting or ads. Success metrics are plain SQL queries Dave runs by hand. (PRD Business Model, Success Metrics)
- **N-19.** Never send a notification outside the app. Notifications are `notifications` rows plus the in-app bell, nothing else. The one outbound message is the developer alert for a new `reports` row (`notify-report`, email or Slack webhook). Supabase Auth's own sign-up and password-reset emails are not notifications and are allowed. (PRD §12, §15)
- **N-20.** Never store times in a local timezone. Persist UTC only. Convert to a user's timezone for display only, with the browser Intl API. The booking confirmation screen shows the session time in both parties' local time, each labeled by name. (PRD §7, Tech)
- **N-21.** Never write a free-text subject straight into `subjects`. Store `normalized_name` (lowercase and trimmed), and run an autocomplete against existing `normalized_name` values before creating a new row. (PRD §2)

### Money and environment

- **N-22.** Never add anything that needs a credit card, a paid plan or a paid tier. Never add fees, payments, ads or paid features. (PRD Business Model)
- **N-23.** Never run destructive SQL (`DROP`, `TRUNCATE`, an unfiltered `DELETE` or `UPDATE`) or apply a migration to the hosted Supabase project. There is one production environment and no staging. Write and test migrations locally. Dave applies them. Never deploy to Vercel. (PRD Tech; set by this file)

---

## 4. How is the work arranged?

### Folder layout

```
AGENTS.md                     the one entry file
CLAUDE.md                     one line: @AGENTS.md
.agents/
  rules/                      detail files listed in "Rules files" at the top
    coding-standards.md
    database-schema.md
    design-system-rule.md
    git-conventions.md
    security.md
    uploads-and-storage.md
  skills/                     step-by-step procedures listed in "Skills" at the top
    db-add-table/SKILL.md
    db-rule-function/SKILL.md
    pgtap-rule-test/SKILL.md
    edge-function-job/SKILL.md
    build-ui/SKILL.md
    task-closeout/SKILL.md
docs/
  PRD.md                      source of truth for WHAT
  QUESTIONS.md                open questions for Dave (section 7)
  design/
    DESIGN.md
    tokens/                   generated: tokens.json, peerconnect-tokens.css (npm run tokens)
supabase/
  migrations/                 SQL migrations, one change per file
  functions/
    materialize-availability/
    expire-requests/
    sweep-no-shows/
    create-video-room/
    limit-chat-rate/
    notify-report/
    _shared/                  helpers used by more than one function (guard.ts)
  tests/                      pgTAP tests for every never-rule that lives in the database
  seed.sql                    local fake data only
src/
  app/                        routes only (see below)
  features/
    <feature>/                auth, profile, requests, availability, bookings, chat, call, ratings, safety, notifications
      components/
      hooks/                  TanStack Query hooks for this feature
      schemas.ts              input validators for this feature
  components/ui/              shared, token-driven components
  lib/
    supabase/                 browser and server clients, nothing else
    time/                     the only module that converts or formats times
  stores/                     Zustand stores (UI state only)
  styles/                     Tailwind setup and token wiring
  types/
    database.types.ts         generated from the schema, never hand-edited
public/                       icons and PWA manifest
```

### Routes (exactly these)

`/signup`, `/login`, `/profile/[userId]`, `/profile/edit`, `/requests/new`, `/requests`, `/requests/[id]`, `/availability`, `/requests/[id]/book`, `/bookings`, `/bookings/[id]`, `/chat`, `/bookings/[id]/call`, `/guidelines`, `/notifications`.

`/chat` (approved by Dave, 2026-12-09) is one page: it lists the viewer's chats, and shows one conversation when the URL is `/chat?booking=<booking id>`. Chat does not live inside `/bookings/[id]`. Do not add a page per chat.

`/bookings` (approved by Dave, 2026-12-10, R-11) is one page, called "Sessions" in the signed-in nav: it lists the viewer's own bookings, whether they are the tutor or the requester. `/bookings/[id]` stays the detail page. Do not add a page per list or per filter.

Do not add another page route. Three technical routes are allowed, and all are set by this file: `/` renders the landing page for signed-out visitors and redirects to `/requests` for signed-in users (R-07), `/auth/callback` is the route handler that finishes OAuth and email-confirmation sign-in (B-01), and `/onboarding/eligibility` is an internal rewrite target that renders only the eligibility modal (R-08). It is never linked or redirected to, and a direct visit redirects to `/`.

### Boundaries (what must stay separate)

- **B-01.** Heavy work, scheduled work and webhook handling run in Supabase (database functions or Edge Functions), never in Next.js route handlers or Server Actions. Next.js route handlers are allowed only for the auth callback.
- **B-02.** Business rules live in the database. The UI only mirrors them. A rule enforced only in a component does not exist (see N-07 to N-16).
- **B-03.** Files in `src/app/` compose feature components and set up the route. They contain no Supabase calls and no business logic. The one exception is `src/app/auth/callback/route.ts`, the route handler that B-01 allows: it must call Supabase to finish sign-in (Dave, 2026-12-09).
- **B-04.** Server state lives in TanStack Query only. Zustand holds UI state only, never fetched data.
- **B-05.** `supabase/functions/` and `src/` never import from each other. Share only through the database and the generated types.
- **B-06.** The video provider (Digital Samba) is touched in exactly two places: the `create-video-room` function and one call component. Nothing else imports its SDK.
- **B-07.** `src/lib/time` is the only place that converts or formats time. No other file calls `toLocaleString`, `Intl.DateTimeFormat` or date math on stored values.
- **B-08.** Only `src/lib/supabase/` creates Supabase clients.
- **B-09.** Keep the web code Capacitor-compatible. No server-only assumptions in client features, and no APIs that a wrapped webview lacks.
- **B-10.** The service worker caches the static app shell only. Never cache authenticated API responses, profiles, bookings or messages.

### Build order inside a phase (set by this file)

1. Migration
2. RLS policies and pgTAP tests (N-05)
3. Database or Edge Function
4. Regenerate `src/types/database.types.ts`
5. TanStack Query hooks
6. UI
7. Loading, empty and error states (C-14)
8. End-of-task checklist (section 6)

---

## 5. How should the code look?

Write clean, readable, modern code that a solo developer can maintain a year from now.

- **C-01.** TypeScript `strict`. No `any`. No `@ts-ignore` or `@ts-expect-error`. No non-null `!` assertions to silence the compiler. Use the generated database types.
- **C-02.** Use current, stable, LTS versions:
  - Node.js Active LTS, pinned in `.nvmrc` and `engines`.
  - The latest stable release of every dependency at scaffold time.
  - Never an alpha, beta, rc or canary release.
  - Commit `package-lock.json`.
- **C-03.** Naming:
  - Files and folders use `kebab-case`.
  - React components use `PascalCase`.
  - Functions and variables use `camelCase`.
  - Database objects use the PRD's `snake_case`, verbatim.
- **C-04.** Keep units small: a file under 300 lines, a component under about 150 lines, a function that does one thing. Split before you exceed that.
- **C-05.** Use server components by default. Add `"use client"` only where a component needs state, effects or browser APIs.
- **C-06.** Check `error` on every Supabase call and handle it visibly. Never swallow an error with an empty `catch`. Show the user a clear message.
- **C-07.** No dead code, no commented-out code, no `console.log` left behind. A `TODO` is allowed only with a matching entry in `docs/QUESTIONS.md`.
- **C-08.** Do not duplicate logic. A second copy of the same logic becomes a shared function.
- **C-09.** Comments explain why, not what. Put a header comment on every SQL migration naming the PRD section it implements.
- **C-10.** Validate every input at the boundary with typed validator functions in each feature's `schemas.ts`. A validation library needs Dave's approval (L-04).
- **C-11.** Accessibility is not optional. Use semantic HTML and visible focus states. Meet WCAG AA contrast, and make touch targets at least 44 px. Design mobile-first and check the layout at 360 px width.
- **C-12.** ESLint and Prettier run clean on every change. Never disable a lint rule to get past an error.
- **C-13.** Git: small commits, each citing the PRD section or rule ID it implements. Never force-push. Never commit secrets (N-17). Never push or deploy unless Dave asks.
- **C-14.** Every screen that loads data has a loading state, an empty state and an error state. A screen without all three is not done. Use the PRD's own wording where it gives one (for example the §7 "No slots available" message).

---

## 6. What counts as done?

A task is done only when **every** item below is true.

- **D-01.** `npm run build` finishes with 0 errors. `npm run typecheck` and `npm run lint` also report 0 errors. Add `typecheck` to `package.json` scripts if it is missing.
- **D-02.** Every route you touched loads without console errors, with real loading, empty and error states (C-14).
- **D-03.** Every never-rule (section 3) your change touches is verified with evidence. For database rules this means a pgTAP test run with `supabase test db`. For Edge Function rules it means a Deno test or a written, repeatable manual check with its output. If you cannot run local Supabase, mark those rules **unverified**, never "met".
- **D-04.** You changed only the current phase (P-01). You added no dependency, route, table or column that was not approved.
- **D-05.** You ended with the report below. A task without the report is not done.

### End-of-task report (always, copy this shape)

```
## Task report

**Phase:** <current phase>   **Task:** <one line>

### PRD requirements
| PRD § | Requirement | Status | Evidence |
|---|---|---|---|
| §6 | claim_request checks suspension and blocks | met / partial / not done / blocked | test name or file:line |

### Never-rules touched
| ID | Verified how | Result |
|---|---|---|
| N-07 | pgTAP test claim_request_blocked | met / unverified / FAILED |

### Build
- [ ] npm run build: 0 errors
- [ ] npm run typecheck: 0 errors
- [ ] npm run lint: 0 errors
- [ ] touched routes load with no console errors
- [ ] pgTAP tests pass (or marked unverified above)

### Scope
- Rules files read: <list of .agents/rules files>
- Skills used: <list of .agents/skills>
- New dependencies: none / <list, with approval reference>
- Migrations created (not applied to hosted): <list>
- Gaps or questions raised in docs/QUESTIONS.md: <list or none>
- Deviations from this file or the PRD: none / <list>
```

Mark a requirement **met** only if you can point to evidence. A never-rule marked FAILED, or any unchecked build box, means the task is not done. Say so at the top of the report.

---

## 7. What do you do when unsure?

- **U-01.** Stop work on that piece and ask. Look in this order: this file, then the PRD, then ask Dave. Never choose "the most reasonable reading" of an unclear requirement.
- **U-02.** Never introduce a feature, screen, route, table, column, enum value, dependency or scope that is not in the PRD for the current phase. If you have a good idea, write it in `docs/QUESTIONS.md` and keep going with the approved work.
- **U-03.** Never write spaghetti code to get unstuck. Specifically, never:
  - use `any` or a type cast to silence the compiler.
  - disable lint, disable RLS, or comment out a check.
  - paste a quick patch into one place and copy it to another.
  - add a temporary hack "to fix later".
  - swallow an error, or weaken or delete a test so it passes.
  - move logic into the UI because the database change is harder.

  If the clean solution is blocked, stop and ask.
- **U-04.** Never "fix" the PRD or this file. If you think either one is wrong, report it and wait.
- **U-05.** Ask in this format. Put it in the reply and append it to `docs/QUESTIONS.md`:

  ```
  Blocked on: <one line>
  I read: <PRD § or rule ID>
  Options: A) ... B) ...
  Recommend: <A or B, and why in one line>
  Meanwhile: <what I am doing that is not blocked>
  ```

  If Dave is not reachable, append the question to `docs/QUESTIONS.md`, finish only the unblocked work, and say so in the report.

### Not in the MVP (never build, never propose in code)

Dark mode. Push, email or SMS notifications. Payments. Chat attachments, images, link previews or typing indicators. Profile photos. A moderation admin panel or automated suspension. Multiple languages. A browse-tutors-first flow. A `.edu` check. Group sessions. Automated no-show penalties. Analytics. A staging environment. School or LMS integration.

### Dave's decisions that fill PRD gaps (locked 2026-12-01)

The PRD was silent or contradictory on these seven points. Dave decided each one. Follow them as written. Do not reopen them.

- **R-01. Booking lifecycle (gap in §6, §7, §9).**
  - `claim_request` creates the `bookings` row with `scheduled_start_utc` and `scheduled_end_utc` both NULL and `status = 'confirmed'`. Both columns are nullable. NULL times mean "waiting for a time". Add no new status value (L-11).
  - Chat is live from the moment the booking row exists (§8).
  - The requester picks a slot on `/requests/[id]/book`, built in Phase 2. Booking the slot (`book_slot`, N-09) writes both times.
  - `create-video-room` runs when the slot is booked and stores `daily_room_url`. Build it in Phase 3 and wire it to slot booking then.
  - `sweep-no-shows` never touches a booking with NULL times. The call screen needs both times and a room.
- **R-02. Cancel flows (gap in §3, §6).**
  - Build `cancel_booking(booking_id)` as a database function. Only the booking's two participants may call it. It works only while `status = 'confirmed'`, and either before `scheduled_start_utc` or while the times are NULL.
  - It sets `status = 'cancelled'`, sets the booked slot's `is_booked = false`, and notifies the other participant with a `notifications` row of `type = 'booking_cancelled'`. Chat becomes read-only (N-12).
  - The request stays `claimed` as history. The requester reposts a new request.
  - A requester may cancel their own `open` request, which sets it to `cancelled`. Never cancel a `claimed` request directly. Cancel the booking.
  - `booking_cancelled` is added to the §15 trigger events.
  - Build the request cancel and `cancel_booking` in Phase 2. The cancel button on `/bookings/[id]` comes with that screen in Phase 3.
- **R-03. Scheduler (gap in §3, §7, §10).**
  - `pg_cron` with `pg_net` calls the Edge Functions: `materialize-availability` nightly, `expire-requests` daily, `sweep-no-shows` hourly.
  - Never use Vercel Cron. Hobby runs once per day, with timing off by up to 59 minutes.
  - Before any scheduler work, ask Dave to confirm `pg_cron` and `pg_net` are enabled on the Supabase project. The Supabase docs do not state whether the free plan includes them. If Dave says they are not available, stop (U-01).
  - A paused free project stops all jobs. This is why Phase 5 wakes the project before a demo.
- **R-04. Gate exemptions (gap in §1).** These routes skip the eligibility gate: `/signup`, `/login`, `/guidelines` and `/auth/callback`. `/` is exempt while the visitor is signed out (R-07). `/guidelines` is readable without signing in. Every other route stays gated (N-01).
- **R-05. Suspended users (conflict between §12 and §15).** Do not create an "account suspended" notification, and remove it from the §15 trigger list. The "your account has been suspended" screen from §12 is the notice. N-05 has no exception.
- **R-06. End of call (gap in §9).**
  - Build `complete_booking(booking_id)` as a database function. Only a participant may call it, only after `scheduled_start_utc`, and only while `status = 'confirmed'`. Calling it twice is harmless.
  - The client calls it when a participant leaves the call, then shows the rating modal. The client never writes `bookings.status` directly.
  - Known trade-off, accepted: if a participant's connection drops, the session counts as completed. Do not build a video-provider webhook for this.

- **R-08. Eligibility as a modal (Dave, 2026-12-01).** Amends PRD §1 and N-01. Dave chose this in chat: "the eligibility page should be attached to the create account page and not having its own page, it should be a pop up modal in whatever screen."
  - There is no eligibility page. A signed-in user who has not confirmed eligibility sees a blocking modal on whatever gated screen they open first (after email confirmation, Google sign-in or a password reset). The sign-up form has no eligibility step.
  - Server-blocked: the proxy rewrites the gated request to `/onboarding/eligibility`. The URL in the browser stays the one the user asked for. Only the modal over a plain backdrop is rendered, so no content or data payload of the gated screen is sent, including the RSC payload fetched on client navigation. The rewrite response keeps the session cookies the proxy refreshed.
  - The modal cannot be dismissed (no close button, Escape and backdrop clicks do nothing). Its two checkboxes and wording are the PRD §1 ones. Confirming uses the same write and the same `now()` trigger as before (DB-09, N-04), then refreshes the same URL, which the proxy now lets through.
  - No database change. The write-policy requirement in N-01 and every RLS policy stay as they are.
  - A direct visit to `/onboarding/eligibility` redirects to `/`. Signed-out visitors to a gated route still go to `/login?next=`.

- **R-07. Landing page and motion (Dave, 2026-12-01).**
  - `/` is the signed-out landing page. It explains what PeerConnect is, shows the four-step flow from the PRD Overview, and links to `/signup` and `/login`. It adds no new route.
  - Signed-in users who open `/` are redirected to `/requests`.
  - The intro block on `/login` and `/signup` moves to `/`. Those two screens keep only the form.
  - Copy stays inside the PRD. No "verified" (N-03). No payment, rating-count or school claims.
  - No analytics, tracking or third-party fonts (N-18). No image files unless `uploads-and-storage.md` allows them. Use inline SVG and CSS.
  - Motion is CSS transitions and keyframes only. No new dependency (L-04).
  - Animate `transform` and `opacity` only. No layout shift. No scroll-jacking. No autoplay loop longer than 5 seconds.
  - Every animation honours `prefers-reduced-motion`, and the page reads fully without motion (CS-S20, DS-S06).
  - Durations and easings come from the motion tokens in `docs/design/DESIGN.md`. If a token is missing, stop and ask (DS-01).

- **R-09. Reschedule cut-off (Dave, 2026-12-09).** Resolves PRD Open Question 2 with option (b).
  - A reschedule is allowed only until 1 hour before `scheduled_start_utc`. `reschedule_booking` checks this against the server's `now()`, never the client's clock (N-16).
  - Only a `confirmed` booking with both times set can be rescheduled. A booking still waiting for a time uses "Pick a time" (`book_slot`), not reschedule.
  - The "Reschedule" button on `/bookings/[id]` is hidden from 1 hour before the start. Cancel (R-02) is unchanged and still works until the start.

- **R-10. Video provider (Dave, 2026-12-10).** Replaces Daily.co with Digital Samba Embedded. Amends PRD §9, PRD Tech and Risks, the Video row in L-00, L-14, N-15, N-17, B-06, SEC-05, SEC-14 and SEC-15. Reason: Daily.co's dashboard asks for a credit card before its API can be used, and N-22 and L-02 forbid a card. Digital Samba's free plan asked for none when Dave signed up on 2026-12-10, and two people joined one room.
  - Provider: Digital Samba Embedded, free plan, 10,000 participation minutes a month. Team subdomain `peerconnect.digitalsamba.com`.
  - Rooms: one per booking, created server-side by the Edge Function `create-video-room` (renamed from `create-daily-room`; folder `supabase/functions/create-video-room/`), triggered from the database after `book_slot` writes the times (DB-13, confirmed 2026-12-09).
  - The column stays `bookings.daily_room_url` (L-10). It now holds the Digital Samba room URL. Do not rename it without Dave's approval.
  - Secrets: `DIGITAL_SAMBA_TEAM_ID` and `DIGITAL_SAMBA_DEVELOPER_KEY`, only in Supabase secrets, and for local runs only in the untracked `supabase/.env.local` (SEC-05, N-17). Dave creates and sets them himself. The agent never sees them.
  - Room settings (SEC-15): a maximum of 2 participants, recording, transcription and live streaming off, and a provider-generated name that is not guessable. Read Digital Samba's current REST documentation first and do not guess property names. If a setting does not exist, or the generated name is guessable, stop and ask (U-01).
  - Call frame: a plain iframe or the official `@digitalsamba/embedded-sdk` (an official client package of a locked tool, L-04). The SDK is imported only in the one call component (B-06). Permissions are `camera; microphone; autoplay; display-capture` (SEC-14) and the CSP `frame-src` allows `https://*.digitalsamba.com` and nothing else for video. The client-side leave event calls `complete_booking` (R-06). There is no provider webhook.
  - Free-plan limits: Digital Samba branding is visible. At the 10,000-minute cap, new calls fail until the quota resets (PRD Risks). If Digital Samba ever asks for a card or payment to continue, stop (N-22, U-01).
  - Unchanged: the N-15 timing rule (the call opens at the server's `now() >= scheduled_start_utc - 10 minutes`), N-11, R-06 and the DB-13 approach.
  - Do not use the Daily.co API or create a Daily.co key.

- **R-11. Sessions list (Dave, 2026-12-10).** Adds the route `/bookings` and amends PRD §7. Dave found that a tutor has no way back to a claimed booking: a claimed request leaves the tutor's `/requests` list, and nothing else links to `/bookings/[id]`. Dave said: "there can also be a screen for the tutor for bookings for the recent ones and the old ones and under that the rescheduling can be there."
  - One page, `/bookings`, labelled "Sessions" in the signed-in nav between Availability and Chat. It lists every booking the viewer is part of, as tutor or as requester, with a plain label saying which.
  - Two sections: Upcoming (status `confirmed`, with no time yet or an end time still in the future) and Past (everything else: `completed`, `cancelled`, `no_show`, and a `confirmed` booking whose end time has passed). Each has loading, empty and error states (C-14).
  - Each card shows the other person's name, the subject, the session time in the viewer's own time zone through `src/lib/time` (B-07), the status, and the reschedule state: "N reschedules left" with a Reschedule action, "No reschedules left" in plain words when the limit is used, the plain line "Too close to the start to reschedule" (no button) once the cut-off has passed, and nothing on a session that is closed or already over. A session still waiting for a time shows "Pick a time" for the requester. Reschedule opens the existing picker on `/bookings/[id]`. The database stays the authority (R-09, N-16); the card only mirrors it.
  - No new table, column or enum value (L-10, L-11). Participants already read their own bookings (N-11). Any server value the card needs that the current queries do not return is added in a new migration only if truly required, and reported.
  - Unchanged: R-01, R-02, R-09, N-16 and every other rule.

- **R-12. Unblock (Dave, 2026-12-13).** Amends PRD §12, DB-05 and DB-06. The PRD creates blocks but never says they can be undone. Dave chose to allow it, so a mis-tap is not permanent.
  - A person can delete only their own `blocks` row (`blocker_id = auth.uid()`), through a `DELETE` policy that also requires `is_suspended = false` (N-05). Nobody else can delete a block. The blocked person is never told about a block or its removal.
  - `/profile/[userId]` shows "Unblock" when the viewer has blocked that person and "Block" otherwise. No new route (P-01) and no list of blocked people.
  - Nothing else about blocking changes: while a row exists it still works in both directions (N-07, N-08).

- **R-13. Report alerts (Dave, 2026-12-13).** Settles how `notify-report` (PRD §12, N-19) sends its one outbound message: a Slack incoming webhook, not email.
  - A database trigger on `reports` insert calls `notify-report` through `private.invoke_edge_function` (add the name to its allow-list), the same way as the video-room trigger (R-10). The function checks the shared secret (SEC-09) and posts to the webhook.
  - Secret: `REPORT_SLACK_WEBHOOK_URL`, only in Supabase Edge Function secrets and, for local runs, the untracked `supabase/.env.local` (SEC-05, N-17). Dave creates the webhook in his own Slack and sets it himself. The agent never sees it.
  - The Slack message carries ids only: report id, reporter id, reported user id and the booking id if there is one. Never the report text (SEC-07). Dave reads the report itself in the Supabase table editor.
  - The alert is best effort: if the webhook fails, the report is still saved and only a fixed warning is raised, as with the video-room trigger.
  - No other outbound message of any kind (N-19).

- **R-14. Notification timestamp (Dave, 2026-12-03, recorded 2026-12-14).** Amends PRD §15 and L-10. The PRD lists `notifications` as `id`, `user_id`, `type`, `payload`, `read_at`. Dave approved one extra column, `created_at timestamptz not null default now()`, so the `/notifications` list can be ordered and dated. It came with `20261203074600_add_notifications_created_at.sql`. Rows that existed then share that migration's time. Nothing else about the table changes: same type CHECK, ids-only payloads, and clients still read their own rows and update only `read_at`.

### Resolved item

- **O-01. Resolved 2026-12-04.** Dave confirmed that `pg_cron` and `pg_net` are enabled on the hosted PeerConnect Free project (Database, Extensions: `pg_cron` in `pg_catalog`, `pg_net` in `extensions`). Phase 2 scheduler work (R-03) may go ahead.
