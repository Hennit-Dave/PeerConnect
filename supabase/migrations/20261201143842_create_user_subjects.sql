-- PRD §2. Implements L-11; DB-01 to DB-06, DB-16 to DB-18.

create type public.user_subject_role as enum ('tutor', 'seeking');

create table public.user_subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  role public.user_subject_role not null,
  unique (user_id, subject_id, role)
);

create index user_subjects_subject_id_role_idx on public.user_subjects (subject_id, role);
create index user_subjects_user_id_idx on public.user_subjects (user_id);

alter table public.user_subjects enable row level security;

revoke all on public.user_subjects from anon, authenticated;
grant select on public.user_subjects to authenticated;
grant insert (user_id, subject_id, role) on public.user_subjects to authenticated;
grant delete on public.user_subjects to authenticated;

create policy user_subjects_select_active on public.user_subjects
  for select to authenticated
  using (public.is_active_user());

create policy user_subjects_insert_own on public.user_subjects
  for insert to authenticated
  with check (
    public.is_active_user()
    and user_id = (select auth.uid())
  );

create policy user_subjects_delete_own on public.user_subjects
  for delete to authenticated
  using (
    public.is_active_user()
    and user_id = (select auth.uid())
  );
