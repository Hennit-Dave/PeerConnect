# PeerConnect

A peer-to-peer tutoring app for college and university students. Anyone can ask for help in a subject they struggle with, and tutor in a subject they're good at. One account does both. Free to use, no payments, no school involvement.

Built solo as a capstone project by Dave Hennit ([Dave Builds](https://davebuilds.design)).

**Live:** https://peer-connect-tau.vercel.app

## How it works

1. A student **posts a help request** for a subject.
2. Tutors who offer that subject get an **in-app notification**.
3. One tutor **claims** the request. That creates a booking.
4. The requester **picks a time** from the tutor's availability.
5. They **chat** in the app, then meet on an **embedded video call**.
6. Afterwards they **rate each other**. Ratings are blind: you only see your own, and profiles show averages.

Other things it does: reschedule (up to twice) and cancel, report and block users, and a Guidelines page.

Eligibility (18 or older, college student) is **confirmed by the user**, not verified. There is no `.edu` check.

## Stack

| Area | Choice |
|---|---|
| App | Next.js (App Router), TypeScript `strict`, Tailwind CSS v4 |
| Data in the browser | TanStack Query for server state, Zustand for UI state only |
| Backend | Supabase: Postgres, Auth (email and Google), Realtime, Edge Functions |
| Scheduled jobs | Supabase `pg_cron` with `pg_net` |
| Video | Digital Samba Embedded (free plan), one room per booking |
| Scheduling UI | `react-day-picker`; times stored in UTC, shown in each person's own time zone |
| Hosting | Vercel Hobby |

Everything runs on free tiers. No credit card is attached to any service.

## Where the rules live

Most rules are enforced **in the database**, not the UI: row-level security on every table, and database functions for claiming a request, booking a slot, cancelling, rescheduling, completing a call and rating. The UI only mirrors them.

- 13 tables, 46 migrations in `supabase/migrations/`
- Edge Functions in `supabase/functions/`: `create-video-room`, `expire-requests`, `materialize-availability`, `notify-report`, `sweep-no-shows`
- 34 pgTAP test files in `supabase/tests/database/`
- 245 unit tests in `src/` (Node's built-in test runner)

## Project docs

- [`docs/PRD.md`](docs/PRD.md): what to build
- [`docs/PRD_amendments.md`](docs/PRD_amendments.md): decisions made after the PRD
- [`AGENTS.md`](AGENTS.md): the build rules (what's locked, what must never happen, what "done" means). The app was built in phases with an AI coding agent working under these rules.
- [`docs/design/`](docs/design/): design tokens and the design system
- [`docs/QUESTIONS.md`](docs/QUESTIONS.md): open questions and how they were settled

## Run it locally

You need Node 24 (see `.nvmrc`), npm, Docker, and the [Supabase CLI](https://supabase.com/docs/guides/local-development).

```bash
npm install
supabase start                      # local Postgres, Auth and Edge Functions
cp .env.example .env.local          # then fill in the local URL and anon key that `supabase start` prints
npm run dev                         # http://localhost:3000
```

Local fake data lives in `supabase/seed.sql`.

Video calls need a Digital Samba account and server-side secrets set on the Edge Function. See `supabase/functions/create-video-room/manual-check.md`. Report alerts need a Slack webhook for `notify-report`. Neither is needed to browse the rest of the app.

### Checks

```bash
npm run lint
npm run typecheck
npm test                 # unit tests
supabase test db         # pgTAP tests (needs the local stack running)
npm run build
```

## Limits worth knowing

- **No service worker yet.** The app has a manifest and installs to a phone's home screen, but it does not work offline. `next-pwa` doesn't register in an App Router app, and the options were decided against for the MVP.
- **Sign-up emails** use Supabase's default sender, which only delivers to project team members. Google sign-in works for anyone.
- **The free Supabase project pauses** after about a week of inactivity. Wake it before a demo.
- Notifications are in-app only. There is no push, email or SMS.

## License

Capstone project. No license is granted; all rights reserved.
