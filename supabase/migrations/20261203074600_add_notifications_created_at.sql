-- PRD §15. Implements L-10 (Dave approved notifications.created_at on 2026-12-03) and DB-16.
-- Adds created_at for chronological ordering; client grants stay SELECT + UPDATE (read_at) only.

alter table public.notifications
  add column created_at timestamptz not null default now();
