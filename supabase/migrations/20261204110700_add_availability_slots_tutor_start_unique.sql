-- PRD §7. Implements N-09. One row per tutor and start so two materialization
-- runs can use ON CONFLICT DO NOTHING. Checked locally for duplicates before adding.

create unique index availability_slots_tutor_start_uniq
  on public.availability_slots (tutor_id, start_utc);
