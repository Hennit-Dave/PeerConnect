-- PRD §3. Implements N-01, N-05; DB-01 to DB-05, DB-18.

create table public.request_subjects (
  request_id uuid not null references public.requests (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  primary key (request_id, subject_id)
);

create index request_subjects_subject_id_idx on public.request_subjects (subject_id);

alter table public.request_subjects enable row level security;

revoke all on public.request_subjects from anon, authenticated;
grant select on public.request_subjects to authenticated;
grant insert (request_id, subject_id) on public.request_subjects to authenticated;

create policy request_subjects_select_visible_request on public.request_subjects
  for select to authenticated
  using (
    public.is_active_user()
    and exists (
      select 1 from public.requests r
      where r.id = request_id
    )
  );

create policy request_subjects_insert_requester on public.request_subjects
  for insert to authenticated
  with check (
    public.is_eligible_user()
    and exists (
      select 1 from public.requests r
      where r.id = request_id and r.requester_id = (select auth.uid())
    )
  );
