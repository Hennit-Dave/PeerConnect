-- PRD §2. Implements N-21, L-13; DB-01 to DB-05, DB-16 to DB-18.

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 100),
  normalized_name text not null
    check (char_length(btrim(normalized_name)) between 1 and 100)
);

create unique index subjects_normalized_name_key on public.subjects (normalized_name);

alter table public.subjects enable row level security;

revoke all on public.subjects from anon, authenticated;
grant select on public.subjects to authenticated;
grant insert (name, normalized_name) on public.subjects to authenticated;

create policy subjects_select_active on public.subjects
  for select to authenticated
  using (public.is_active_user());

create policy subjects_insert_active on public.subjects
  for insert to authenticated
  with check (public.is_active_user());

-- Normalize on write (N-21).
create or replace function public.normalize_subject_name()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.normalized_name := lower(btrim(new.normalized_name));
  if new.name is null or btrim(new.name) = '' then
    new.name := new.normalized_name;
  else
    new.name := btrim(new.name);
  end if;
  return new;
end;
$$;

revoke execute on function public.normalize_subject_name() from public, anon, authenticated;

create trigger subjects_normalize_before_insert
  before insert on public.subjects
  for each row execute function public.normalize_subject_name();
