-- PRD §15. Implements R-14, L-10, L-12, CS-S14; DB-S02. Keeps N-05, N-19, DB-05, DB-06, DB-17.
--
-- The /notifications list reads one person's rows newest first, a page at a time, so it needs an
-- index in that order. The unread count keeps using notifications_user_id_read_at_idx.
--
-- The column R-14 approves, created_at timestamptz not null default now(), is already here: it
-- came with 20261203074600 (Dave approved it on 2026-12-03). Rows that existed when that ran all
-- share its run time, so their order among themselves is arbitrary; the id only keeps it stable
-- from one page to the next. Nothing else about the table changes: same type CHECK, payload,
-- policies and grants, and every function that writes a notification is untouched.

create index notifications_user_id_created_at_id_idx
  on public.notifications (user_id, created_at desc, id desc);
