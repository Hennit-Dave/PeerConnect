# Coding Standards — PeerConnect

**Scope:** TypeScript, React and Next.js code in `src/`, and Edge Function code in `supabase/functions/`.
**Read before:** writing or changing any file in `src/` or `supabase/functions/`.
**Authority:** This file adds detail to AGENTS.md section 5. AGENTS.md wins on any conflict, and the PRD wins on WHAT to build. If they conflict, stop and ask (AGENTS.md U-01). Rule IDs here start with `CS-`.

**Two tiers.** Under **Laws**, breaking a rule fails the task even if the code runs and the feature works. Under **Style**, a break is fixed in review and does not fail the task. Do not argue a Style rule into a Law, or a Law into a Style rule.

---

## Laws

- **CS-01.** On sign-out, and whenever the signed-in user changes, do all of these before redirecting to `/login`: call `queryClient.clear()`, reset every Zustand store, and remove every Realtime channel. People sign in on shared campus computers. The next person must never see the previous person's requests, bookings or messages. (AGENTS.md B-04, B-10)
- **CS-02.** Create a Realtime channel only inside `src/features/chat`, only inside an effect, and always remove it in that effect's cleanup. Use one channel per `booking_id`. A leaked channel keeps delivering messages to a screen that should no longer see them. (PRD §8; AGENTS.md N-06)
- **CS-03.** Never update the screen optimistically for an action that a database rule can refuse: claim, book a slot, cancel, complete, reschedule, rate, report, block. Wait for the database's answer, then show what it said. After a failed claim, show an error and refetch the request list. (PRD §6; AGENTS.md B-02)
- **CS-04.** Never use the browser's clock (`Date.now()`, `new Date()`) to decide anything a rule depends on: when the call opens, when a request expires, whether a reschedule is still allowed, whether a message is rate-limited. The database decides, using server time. The client may show a countdown, but never gates on it. (PRD §9, §13; AGENTS.md N-15)
- **CS-05.** A mutation button is disabled while its request is pending. A second click must not send a second request. (A double claim, double report or double rating is a user-trust failure even when the database catches it.)

---

## Style

### Structure and naming

- **CS-S01.** Import order: React and Next, third-party packages, `@/` aliases (`@/` points to `src/`), then relative paths. One blank line between groups.
- **CS-S02.** Use named exports. Use a default export only where Next.js requires one (`page`, `layout`, `route`, `error`, `loading`).
- **CS-S03.** No barrel files (`index.ts` that re-exports other files). Import from the file that defines the thing.
- **CS-S04.** File names: `request-card.tsx` exports `RequestCard`. Hooks: `use-claim-request.ts` exports `useClaimRequest`. Tests: `request-card.test.tsx` next to the file.
- **CS-S05.** Name a component's props `<Component>Props`. Never spread an unknown object onto a DOM element.
- **CS-S06.** Booleans start with `is`, `has` or `can`. Name a function after what it does (`claimRequest`, not `handleClick2`).

### Logic

- **CS-S07.** Return early instead of nesting. No nested ternaries. Keep nesting at 3 levels or fewer.
- **CS-S08.** Use `async`/`await`. No `.then()` chains.
- **CS-S09.** No magic numbers. Give every PRD number a named constant in the feature's `constants.ts` (for example `MAX_OPEN_REQUESTS = 5`, `MAX_RESCHEDULES = 2`). The constant only mirrors the database for display. The database stays the authority (AGENTS.md B-02).
- **CS-S10.** Compute derived values while rendering. Do not copy them into state. Use `useEffect` only to sync with something outside React.
- **CS-S11.** Use `useMemo` and `useCallback` only for a measured problem, never by habit.
- **CS-S12.** Keep each feature's query keys in one `keys.ts` as arrays, `[entity, ...params]`. Include the user id for user-scoped data.

### Data access

- **CS-S13.** Name the columns you need in every Supabase `select`. Never `select('*')`.
- **CS-S14.** Every list query has a `limit` and a way to load more. `/requests` and `/notifications` paginate.
- **CS-S15.** Handle `error` once per call in the hook, not in each component. Components receive a ready-made state: loading, empty, error, or data (AGENTS.md C-06, C-14).

### Edge Functions

- **CS-S16.** One folder per function, with an `index.ts` entry point. Keep each function small, single-purpose and idempotent: running it twice must be harmless (the scheduler can fire twice).
- **CS-S17.** Edge Functions run on Deno. Use `npm:` or `jsr:` specifiers for imports. Do not import Node-only modules.

### Tests

- **CS-S18.** Name a test after the behaviour, not the function: `rejects a claim from a blocked tutor`. One pgTAP file per table or function in `supabase/tests/`, named `<table-or-function>.test.sql`.
- **CS-S19.** Tests run only against the local Supabase stack. Never point a test at the hosted project (AGENTS.md N-23).

### Motion and polish

- **CS-S20.** Respect `prefers-reduced-motion`. Keep transitions short and use only the duration tokens from `docs/design/`.
- **CS-S21.** Do not argue with the formatter. Commit one Prettier config in Phase 1 and run it. Do not hand-format.
