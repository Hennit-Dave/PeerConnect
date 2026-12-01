-- Local fake data only (DB-S05). Emails use @example.test.

-- Seed subjects (no auth users required).
insert into public.subjects (name, normalized_name) values
  ('Calculus I', 'calculus i'),
  ('Organic Chemistry', 'organic chemistry'),
  ('Intro to Psychology', 'intro to psychology'),
  ('Data Structures', 'data structures');
