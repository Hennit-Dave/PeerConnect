-- PRD §1, §2. Implements N-01, N-04, N-05; DB-01 to DB-10, DB-12, DB-16 to DB-18; L-14.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text
    check (full_name is null or char_length(btrim(full_name)) between 1 and 100),
  school_name text
    check (school_name is null or char_length(btrim(school_name)) between 1 and 100),
  bio text
    check (bio is null or char_length(btrim(bio)) between 1 and 500),
  avg_rating numeric(3, 2),
  rating_count integer not null default 0
    check (rating_count >= 0),
  is_suspended boolean not null default false,
  age_eligibility_confirmed boolean not null default false,
  policy_accepted_at timestamptz
);

alter table public.profiles enable row level security;

-- Shared helpers used by every RLS policy (N-05). Created after profiles (DB skill step 9).
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.is_suspended = false
  );
$$;

create or replace function public.is_eligible_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_suspended = false
      and p.age_eligibility_confirmed = true
  );
$$;

revoke execute on function public.is_active_user() from public, anon;
revoke execute on function public.is_eligible_user() from public, anon;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_eligible_user() to authenticated;

-- Own-row eligibility for middleware (DB-10, DB-12). Never returns another user's fields.
create or replace function public.get_own_eligibility()
returns table (
  age_eligibility_confirmed boolean,
  policy_accepted_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.age_eligibility_confirmed, p.policy_accepted_at
  from public.profiles p
  where p.id = (select auth.uid());
$$;

revoke execute on function public.get_own_eligibility() from public, anon;
grant execute on function public.get_own_eligibility() to authenticated;

revoke all on public.profiles from anon, authenticated;
-- DB-10: public columns only on SELECT
grant select (
  id,
  full_name,
  school_name,
  bio,
  avg_rating,
  rating_count
) on public.profiles to authenticated;
-- DB-05 / DB-08: UPDATE allowed columns only (no protected columns)
grant update (
  full_name,
  school_name,
  bio,
  age_eligibility_confirmed
) on public.profiles to authenticated;

create policy profiles_select_active on public.profiles
  for select to authenticated
  using (public.is_active_user());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (public.is_active_user() and id = (select auth.uid()))
  with check (public.is_active_user() and id = (select auth.uid()));

-- Create a profiles row for each new auth user (L-14).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- N-04, DB-09: policy_accepted_at from now(); age_eligibility_confirmed false→true only.
create or replace function public.set_policy_accepted_at()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.age_eligibility_confirmed and not new.age_eligibility_confirmed then
    raise exception 'not_allowed';
  end if;
  if not old.age_eligibility_confirmed and new.age_eligibility_confirmed then
    new.policy_accepted_at := now();
  else
    new.policy_accepted_at := old.policy_accepted_at;
  end if;
  return new;
end;
$$;

revoke execute on function public.set_policy_accepted_at() from public, anon, authenticated;

create trigger profiles_policy_accepted_before_update
  before update on public.profiles
  for each row execute function public.set_policy_accepted_at();
