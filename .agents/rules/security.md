# Security — PeerConnect

**Scope:** authentication, authorization, secrets, input and output handling, Edge Function access, browser security settings, data minimization, and the dashboard settings only Dave can change.
**Read before:** touching auth or sessions, any Edge Function, any form or user-generated text, `next.config`, middleware, environment variables, the video provider integration, or anything that collects or stores personal data.
**Authority:** This file adds detail to AGENTS.md section 3 (N-01 to N-23). AGENTS.md wins on any conflict. Stop and ask on a conflict (AGENTS.md U-01). Rule IDs here start with `SEC-`.

**Why this file is strict.** The users are students. The PRD admits that eligibility is self-attested and that a minor could end up on a call (PRD Risks). The app has no moderation staff. So the controls in the code are the only protection users have.

**Two tiers.** **Laws** fail the task if broken, even when the feature works. **Checks and settings** are verified or handed to Dave.

---

## Laws

### Identity and access

- **SEC-01.** Decide who the user is only from a verified session. In the database, use `auth.uid()`. In Next.js server code, call `supabase.auth.getUser()`, which validates the token with Supabase. Never use `getSession()`, or read the cookie yourself, to make an access decision. Session data from the cookie can be forged.
- **SEC-02.** Never trust an identity sent by the client. `requester_id`, `tutor_id`, `sender_id`, `rater_id`, `reporter_id` and `blocker_id` come from `auth.uid()` or are forced to equal it in a `WITH CHECK` (database-schema.md DB-03). Never accept a user id from a request body or a URL as "who is acting".
- **SEC-03.** Check access on the server for every action, even when the interface already hides the button (AGENTS.md B-02). A route that renders for the wrong person is a leak even if the data call fails.
- **SEC-04.** A login or sign-up redirect target (`next`, `redirect`, `returnTo`) must be a relative path on this site that starts with a single `/`. Reject anything else, including `//host`, `https://...` and `\`. The OAuth callback `/auth/callback` follows the same rule. This blocks open-redirect phishing.

### Secrets and environments

- **SEC-05.** Only the Supabase URL and the Supabase anon key may be in a `NEXT_PUBLIC_*` variable. The service-role key, the Digital Samba developer key and team id (R-10) and every webhook secret live only in Supabase secrets. For local runs the developer key may sit in the untracked `supabase/.env.local` and nowhere else. No file the agent can read may contain a **hosted** project's service-role key or any other production secret (AGENTS.md N-17, N-23).
- **SEC-06.** Never show a user, or return from an API, a raw database error, SQL, a policy name, a table or column name, a stack trace or an internal id that the user did not already own. Map errors to fixed plain-language messages (design-system-rule.md DS-14). Log the detail on the server.
- **SEC-07.** Never log or print message text, bios, reasons for reports, email addresses, tokens, JWTs, or full user objects. Log ids and event names only.
- **SEC-08.** The agent works against the **local** Supabase stack. The local `.env.local` points at `http://127.0.0.1:54321`. Never point a development or test run at the hosted project. There is no staging, so a mistake there is a production mistake.

### Edge Functions

- **SEC-09.** No Edge Function is open to the public internet. Every function authenticates its caller:
  - A function called by users keeps JWT verification on and also checks `auth.uid()` inside.
  - A function called by `pg_cron` or `pg_net` (`materialize-availability`, `expire-requests`, `sweep-no-shows`, `notify-matching-tutors`, `create-video-room`, `notify-report`) requires a shared secret in a request header, kept in Supabase secrets and compared in constant time. The public anon key is never enough.
  - A function that receives a webhook verifies the sender's signature before acting (AGENTS.md N-17). The MVP has no inbound video-provider webhook (R-06). Do not add one.
- **SEC-10.** Edge Functions use the service-role key only for the work AGENTS.md L-14 names, and they validate their input as strictly as a public endpoint would.

### Input and output

- **SEC-11.** Render all user-written text (`bio`, `description`, `comment`, `reason`, `messages.content`, `full_name`, `school_name`, subject names) as plain text. Never use `dangerouslySetInnerHTML`. Never render user text as Markdown or HTML. Never turn text into links, because the MVP has no link previews (PRD §8). This blocks script injection.
- **SEC-12.** Validate every input twice: with the validator in the feature's `schemas.ts` for a good error message, and in the database with `CHECK` constraints as the real guard (database-schema.md DB-17).

### Browser protections

- **SEC-13.** Set these response headers in `next.config` in Phase 1, and keep them:
  - `Content-Security-Policy` allowing only: this app, the Supabase project URL (including its `wss://` address), and the Digital Samba domain (`https://*.digitalsamba.com`) for the call frame. Add nothing else without Dave's approval.
  - `X-Content-Type-Options: nosniff`.
  - `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy` that allows camera and microphone for this app and blocks geolocation and everything else.
  - `frame-ancestors 'none'` (through the CSP), so no other site can embed PeerConnect.
- **SEC-14.** The video call frame gets only the permissions a call needs: `allow="camera; microphone; autoplay; display-capture"`. Nothing else.

### Video rooms

- **SEC-15.** Create each room in `create-video-room` with:
  - a maximum of 2 participants,
  - recording, transcription and live streaming off,
  - a name generated by the provider (confirm in its documentation that it is random, not sequential or guessable). Never build a room name from a booking id, a user id or a name, because a guessable URL lets a stranger join a call.
  Property names follow Digital Samba's current API. Check its documentation before you write the call, and do not guess them. If a setting above does not exist, or the room name is guessable, stop and ask (U-01).

### Data minimization

- **SEC-16.** Collect only what the PRD's tables hold. Never ask for or store a date of birth, phone number, home address, student id, school email, photo or government id. The Guidelines page says what is collected (PRD §14). Any new data point needs Dave's approval and an update to that page first.
- **SEC-17.** Never add a way to find a person outside the app: no email or phone shown on a profile, no export of user lists, no admin page (PRD Non-Goals).

---

## Checks and settings

- **SEC-C01.** Before you finish a task that adds or upgrades a dependency, run `npm audit` and put any high or critical finding in the report. Never add a package with an unfixed critical vulnerability.
- **SEC-C02.** After a change to auth, policies or headers, test the failing case on purpose: a signed-out user, a suspended user, a blocked user, a user who is not a participant, and a forged id. Name each test in the report.
- **SEC-C03.** **Dashboard settings only Dave can change.** The agent cannot set these. In the Phase 1 report, list them and ask Dave to confirm each:
  - Email confirmation on for email sign-ups.
  - Anonymous sign-ins off.
  - Sign-in providers: only email and Google on.
  - Redirect URL allow-list: the production URL and `http://localhost:3000` only.
  - Edge Function secrets set in Supabase, not in the repository.
  - `pg_cron` and `pg_net` enabled (AGENTS.md O-01).
