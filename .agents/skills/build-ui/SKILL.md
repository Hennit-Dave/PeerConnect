---
name: build-ui
description: Build or change a PeerConnect screen or shared component. Use for "screen", "page", "route", "component", "src/components/ui", "button", "card", "badge", "form", "modal", "Tailwind", "tokens", "TanStack Query hook", "useQuery", "useMutation", "loading state", "empty state", "error state", "uxkin", "find_ui_references", "get_journey", "360px", "focus state", "contrast", "/requests", "/availability", "/bookings", "/profile", "/guidelines", "/notifications", "/login", "/signup", "/onboarding".
---

# build-ui

Teaches how to build one screen or shared component, from reference to checks.
Laws live in `.agents/rules/design-system-rule.md` (DS-01 to DS-17) and `.agents/rules/coding-standards.md` (CS-01 to CS-05). AGENTS.md L-20 to L-23, B-03, B-04, B-07, C-05, C-11, C-14 also apply.

## Which route belongs to which phase

| Route | PRD § | Phase |
|---|---|---|
| `/signup`, `/login`, `/onboarding/eligibility` | §1 | 1 |
| `/profile/[userId]`, `/profile/edit` | §2 | 1 |
| `/guidelines` | §14 | 1 |
| `/requests/new` | §3 | 2 |
| `/requests` | §5 | 2 |
| `/requests/[id]` | §6 | 2 |
| `/availability` | §7 | 2 |
| `/requests/[id]/book` | §7, R-01 | 2 |
| `/bookings/[id]` | §7, §8, §13 | 3 (rating modal and report/block in 4) |
| `/bookings/[id]/call` | §9 | 3 |
| `/notifications` | §15 | 4 |

These are the only page routes (section 4 of AGENTS.md). `/` and `/auth/callback` are the two technical routes.

## Steps

1. Read **Current phase** in AGENTS.md. If the route is not in that phase, stop (P-01).
2. Read the PRD section for the screen, then read `.agents/rules/design-system-rule.md` and `.agents/rules/coding-standards.md` in full.
3. Fetch the layout reference (L-23). Skip this step only for a screen not in the L-23 table.
   1. Call `list_collections`. If Dave has one, call `get_collection` and use it first.
   2. Otherwise call `find_ui_references` for an app screen, `get_journey` for a full flow, or `find_ui_materials` for a website design system. Use the L-23 table to pick the reference.
   3. Write down only layout and flow notes. Copy no colour, font, logo or wording (DS-16).
   4. If uxkin is unavailable or returns nothing useful, build from the PRD and the tokens and say so in the report.
4. Read the parts of `docs/design/DESIGN.md` you need (§8 Tailwind config, §9 component defaults). Check the exact class names against the Tailwind setup in `src/styles/`. If the two disagree, or a token is missing, stop and ask (DS-01, U-01).
5. List what already exists in `src/components/ui/`. Reuse it. Build a new shared piece only if none fits (DS-S01).
6. Build each missing shared component in `src/components/ui/` (skeleton 1):
   - semantic token classes only (DS-02, DS-03),
   - every state in DS-10: default, hover, focus, active, disabled, and loading and error for submit controls,
   - a touch target of at least 44 px (C-11),
   - a text label on every status (DS-08).
7. Write the feature files in `src/features/<feature>/`:
   - `keys.ts` with array keys that include the user id (CS-S12),
   - `constants.ts` for each PRD number (CS-S09),
   - `schemas.ts` with typed validators for each form (C-10),
   - the hook in `hooks/` (skeleton 2).
8. In each hook:
   - name every column in `select` (CS-S13),
   - add a `limit` or `.range` and a way to load more (CS-S14),
   - check `error` once and map it to fixed copy (CS-S15, SEC-06, DS-14),
   - leave blocked and suspended filtering to the database (N-08).
9. For a mutation (skeleton 3): disable the button while pending (CS-05), update nothing optimistically (CS-03), and refetch on settle.
10. Write the feature component with all four states: loading, empty, error, data (skeleton 4). Use the PRD's own wording where it gives one (C-14, DS-S05).
11. Render user text as plain text (SEC-11). Show times only through `src/lib/time` (B-07, DS-15). Never decide anything from the browser clock (CS-04).
12. Write the route file (skeleton 5). It composes only and holds no Supabase call and no logic (B-03). Make it a server component unless it needs state, effects or browser APIs (C-05).
13. For a Realtime channel, work only inside `src/features/chat`, inside an effect, and remove it in the cleanup (CS-02). For sign-out, follow CS-01.
14. Check the screen by hand:
    - 360 px wide with no horizontal scroll (DS-S03),
    - keyboard only: every control reachable, focus visible (DS-09),
    - each new text and background pair measured, with the ratio listed in the report (DS-07),
    - `prefers-reduced-motion` honoured (DS-S06).
15. Run `npm run lint`, `npm run typecheck` and `npm run build`. Open the route and read the browser console. It must be clean (D-02).
16. Load `task-closeout`.

## Skeletons

Class names below follow `DESIGN.md` §8 and §9. Confirm them in step 4 before you use them.

### 1. Shared component (`src/components/ui/button.tsx`)

```tsx
import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  isPending?: boolean;
};

export function Button({ isPending = false, disabled, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || isPending}
      aria-busy={isPending}
      className="min-h-11 rounded-button bg-tertiary px-4 font-semibold text-tertiary-on focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-containerHigh disabled:text-onSurfaceVariant"
      {...rest}
    >
      {children}
    </button>
  );
}
```

### 2. Query hook with pagination (`features/requests/hooks/use-request-list.ts`)

```ts
'use client';

import { useInfiniteQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase/browser'; // use the export name that file defines

import { PAGE_SIZE } from '../constants';
import { toUserMessage } from '../error-messages';
import { requestKeys } from '../keys';

export function useRequestList(userId: string) {
  return useInfiniteQuery({
    queryKey: requestKeys.list(userId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase
        .from('requests')
        .select('id, description, status, created_at, expires_at')
        .eq('status', 'open')
        .neq('requester_id', userId) // PRD §5: hide own requests. Blocks are hidden by RLS.
        .order('created_at', { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (error) throw new Error(toUserMessage(error.message));
      return data;
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
  });
}
```

```ts
// features/requests/keys.ts
export const requestKeys = {
  list: (userId: string) => ['requests', 'list', userId] as const,
  detail: (userId: string, requestId: string) => ['requests', 'detail', userId, requestId] as const,
};
```

```ts
// features/requests/error-messages.ts
const MESSAGES: Record<string, string> = {
  already_claimed: 'Someone else claimed this request first. The list has been refreshed.',
  blocked: 'You cannot claim this request.',
  own_request: 'You cannot claim your own request.',
  not_allowed: 'You cannot do that right now.',
};

export function toUserMessage(code: string): string {
  return MESSAGES[code] ?? 'Something went wrong. Please try again.';
}
```

### 3. Guarded mutation (`features/requests/hooks/use-claim-request.ts`)

```ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase/browser';

import { toUserMessage } from '../error-messages';

export function useClaimRequest(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (requestId: string) => {
      const { data, error } = await supabase.rpc('claim_request', {
        request_id: requestId,
        tutor_id: userId,
      });
      if (error) throw new Error(toUserMessage(error.message));
      return data;
    },
    // CS-03: no optimistic update. Refetch whatever the database decided.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['requests'] }),
  });
}
```

### 4. Four states (`features/requests/components/request-list.tsx`)

```tsx
'use client';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { ListSkeleton } from '@/components/ui/list-skeleton';

import { useRequestList } from '../hooks/use-request-list';

import { RequestCard } from './request-card';

type RequestListProps = { userId: string };

export function RequestList({ userId }: RequestListProps) {
  const list = useRequestList(userId);

  if (list.isPending) return <ListSkeleton />;
  if (list.isError) {
    return <ErrorState message={list.error.message} onRetry={() => list.refetch()} />;
  }

  const items = list.data.pages.flat();
  if (items.length === 0) {
    return <EmptyState message="No open requests match you right now." />;
  }

  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <RequestCard key={item.id} request={item} />
      ))}
    </ul>
  );
}
```

### 5. Route file (`src/app/requests/page.tsx`)

```tsx
import { RequestsScreen } from '@/features/requests/components/requests-screen';

export default function RequestsPage() {
  return <RequestsScreen />;
}
```

## Traps

- A hex value, an arbitrary Tailwind value (`bg-[#...]`, `w-[13px]`) or an inline `style` for colour or size (DS-03).
- A primitive token in a component. Use the semantic tier only (DS-02).
- White text on a coral or red fill (DS-06, L-21).
- `dark:` classes (DS-11, L-22).
- `outline-none` with no replacement focus style (DS-09).
- A status shown by colour alone (DS-08). Show the label in plain words.
- The word "verified" in any copy (N-03, DS-13).
- Copying a uxkin reference's colours, fonts, logo or wording (DS-16). Inventing a reference you never fetched (L-23).
- `select('*')` (CS-S13) and a list with no limit (CS-S14).
- Filtering blocked or suspended users in the component (N-08).
- An optimistic update on claim, book, cancel, complete, reschedule, rate, report or block (CS-03).
- A pending mutation button that stays clickable (CS-05).
- `new Date()`, `Date.now()` or `toLocaleString` in a component (CS-04, B-07).
- `dangerouslySetInnerHTML`, Markdown rendering or auto-links for user text (SEC-11).
- A Supabase call or business logic in a file under `src/app/` (B-03).
- A client-side redirect effect for the eligibility gate. Middleware does it (N-01).
- A second copy of a shared component in a feature folder (DS-S01).
- A new page route, an image avatar, a file input or a dark theme (AGENTS.md "Not in the MVP", UP-01, DS-17).
- A screen with a loading state but no empty or error state (C-14).
- Leaving a Realtime channel open after the screen unmounts (CS-02).
- Showing a raw database error to the user (SEC-06, DS-14).

## Verify before done

- [ ] The route is in the current phase and is one of the listed routes.
- [ ] The screen has loading, empty, error and data states (D-02).
- [ ] No raw colour, size or font value exists in the changed files.
- [ ] Every interactive element has visible focus and a 44 px target.
- [ ] 360 px layout has no horizontal scroll.
- [ ] Each new text and background pair has a measured ratio in the report.
- [ ] The uxkin tool you used and what it returned (or "unavailable") is in the report.
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` report 0 errors.
- [ ] The browser console is clean on the route.

**Tests to write** (use the test runner the repo already has. If none exists, ask in the U-05 format. Dev-only tooling is allowed by L-04):

1. The component renders its loading state while the query is pending.
2. The component renders its empty state when the query returns no rows.
3. The component renders its error state, with a retry control, when the query fails.
4. The component renders rows when the query returns data.
5. Each mutation button is disabled while its request is pending, and a second click sends no second request.
6. Each error code the database can raise maps to its fixed message, and an unknown code maps to the generic message.
7. Each status badge shows its text label.
8. A manual check, recorded in the report: 360 px, keyboard-only pass, focus visible, contrast ratios.
