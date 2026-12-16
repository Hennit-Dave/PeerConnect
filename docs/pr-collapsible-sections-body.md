## Task report

**Phase:** 5   **Task:** Collapsible sections with counts on Sessions, Your requests and Chats

Done. Every build box is checked, no never-rule failed, and all three screens were checked in the browser. There are five agent commits on `phase-5/collapsible-sections` (`8d54dc7`, `56e6480`, `69204ca`, `c156f56`, `b2e6c1c`) plus one follow-up commit that applies Dave's answer to the `no_show` question (below).

### PRD requirements
| PRD § | Requirement | Status | Evidence |
|---|---|---|---|
| §7, R-11 | "Upcoming" and "Past" collapse and show counts. Upcoming starts open, Past starts closed. | met | `sessions-section.tsx`, `sessions-view.tsx`. Browser: "Upcoming 1" open, "Past 13" closed. |
| §5 | "Your requests" collapses with its count (`10+` when the merged list is full). The browse list doesn't change. | met | `your-requests-section.tsx`. Browser: "Your requests 2". The browse list held 1 item before and after collapsing. |
| §8 | `/chat` splits into "Active" (open by default) and "Closed" (closed by default), each with a count | met | `splitChatList` in `chat-list.ts`. Browser: "Active 2" and "Closed 12" (before the no-show follow-up). |
| — | The open or closed choice survives moving between pages and resets on a full reload; no `localStorage` or cookie | met | `section-open-store.ts`, in memory only. Past stayed open after Sessions → Requests → Sessions; a reload restored the defaults. |
| C-14 | Loading, empty and error states are unchanged and sit inside the group; while loading, the header shows no count | met | Browser checks on all three screens. |
| C-11 | A real `<button>` inside the `<h2>` with `aria-expanded` and `aria-controls`, at least 44 px tall, visible focus, Enter and Space | met | Browser: every header is 44 px; click, Enter and Space toggle; a closed panel is `display: none`. |

**How the shared pieces work:**
- **Component:** `collapsible-section.tsx`. Chevron from `lucide-react`, turns over `duration-short ease-standard`, no animation under reduced motion. The panel is `hidden` when closed.
- **Counts:** `count-label.ts` has `formatCount(count, isCapped)` (`"3"` or `"25+"`) and a spoken form ("1 session", "25 or more sessions").
- **Store:** holds only the groups the viewer has toggled, keyed `sessions-upcoming`, `sessions-past`, `requests-own`, `chats-active`, `chats-closed`. Sign-out resets it next to `queryClient.clear()` (CS-01).

**Choices to review:**
- **Chat counts when the list is capped.** The 100 cap applies to the whole chat list, so when it is hit each group shows its own count with a `+` (for example `34+` and `66+`). The "Showing your 100 most recent chats." sentence sits under both groups.
- **The 200% text fix.** At 360 px with 200% text the title, chip and chevron now wrap between words and the chevron keeps its own column. No page overflow on any of the three screens.
- **Screen-reader name.** Computed as "Upcoming , 1 session"; the chip's digit is not read twice.

**No-show chats (answered by Dave, 2026-12-16: B).** The brief grouped chats by the existing `isClosed` flag, which covered only `completed` and `cancelled`, so a `no_show` chat landed under "Active" although the database and the conversation screen treat it as read-only. The follow-up commit sets `isClosed` to "status is not `confirmed`" in `buildChatList`. A `no_show` chat now sits under "Closed" with the "Closed" chip. `chat-list.test.ts` covers it. The change is in the web app, so the installed phone app gets it with the next deploy. The question and its answer are in `docs/QUESTIONS.md`.

### Never-rules touched
| ID | Verified how | Result |
|---|---|---|
| N-12 | The groups only arrange the list; writing is still decided by the database trigger. A chat opened from "Closed" showed "This chat is read-only because the session is closed." with no text box. The `no_show` case is covered by a unit test. | met |
| N-11 | No query, RLS policy, grant or migration changed. `splitChatList` keeps every item (tested with a full 100-chat list). | met |
| N-08 | No filtering moved to the browser. The browse list's query and component are untouched. | met |

### Build
- [x] `npm run build`: 0 errors (agent run, before the follow-up)
- [x] `npm run typecheck`: 0 errors (agent run; re-run after the follow-up)
- [x] `npm run lint`: 0 errors (agent run; follow-up files re-linted)
- [x] `npm test`: 240 passed, 0 failed (agent run; `chat-list.test.ts` re-run after the follow-up: 13 passed)
- [x] Touched routes load with no console errors: `/bookings`, `/requests` and `/chat`, at full width and at 360 px with 200% text
- [x] pgTAP not needed: nothing under `supabase/` changed

**New colour pairs (DS-07)**, all from existing tokens: chip `on-surface` on `surface-container-high` 15.0:1; hover title `primary` on `background` 6.02:1; chevron `on-surface-variant` on `background` 4.63:1.

### Scope
- **Rules files read:** `design-system-rule.md`, `coding-standards.md`, `git-conventions.md`
- **New dependencies:** `zustand` 5.1.0 (`^5.1.0`), in the locked stack, allowed under L-04. `npm audit` findings are all in `next-pwa`'s tree and were there before.
- **Migrations created:** none
- **Design reference:** no uxkin lookup; no screen in the L-23 table changes layout.
- **Gaps or questions raised in docs/QUESTIONS.md:** the no-show chat grouping (answered B).
- **Deviations from this file or the PRD:** none.
