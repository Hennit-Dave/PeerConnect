-- PRD §4, §15. Implements R-02, R-05, N-05; DB-01 to DB-05, DB-16 to DB-18.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null
    check (
      type in (
        'matching_request',
        'request_claimed',
        'booking_rescheduled',
        'booking_cancelled',
        'new_message',
        'rating_received'
      )
    ),
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz
);

create index notifications_user_id_read_at_idx on public.notifications (user_id, read_at);

alter table public.notifications enable row level security;

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy notifications_select_recipient on public.notifications
  for select to authenticated
  using (public.is_active_user() and user_id = (select auth.uid()));

create policy notifications_update_read_recipient on public.notifications
  for update to authenticated
  using (public.is_active_user() and user_id = (select auth.uid()))
  with check (public.is_active_user() and user_id = (select auth.uid()));
