-- =========================================================
-- LiftBook – Supabase PostgreSQL Schema mit Row Level Security
-- 100 % kostenlos (Supabase Free Tier) · DSGVO-tauglich (EU Frankfurt)
-- Einmalig im Supabase Dashboard → SQL Editor → "Run" ausführen.
-- =========================================================

-- 1. Eigene & bearbeitete Übungen (inkl. Fotos als komprimierte Data-URL)
create table if not exists public.exercises (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  name text not null,
  is_custom boolean not null default true,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 2. Trainingspläne / Routinen
create table if not exists public.routines (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  name text not null,
  sort_order integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 3. Abgeschlossene Trainings (Workout Logs)
create table if not exists public.workout_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  name text not null,
  start_time bigint not null,
  total_volume numeric not null default 0,
  total_sets integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 4. Körpermaße
create table if not exists public.measurements (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  measure_date text not null,
  weight numeric,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 5. Benutzereinstellungen (Theme, Akzentfarbe, Einheit, Timer)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- =========================================================
-- Row Level Security (RLS) – strikter Datenschutz pro Benutzer
-- Selbst mit dem öffentlichen "anon" Key kann niemand fremde
-- Daten lesen, ändern oder löschen.
-- =========================================================

alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.workout_logs enable row level security;
alter table public.measurements enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "exercises_owner_all" on public.exercises;
create policy "exercises_owner_all" on public.exercises
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "routines_owner_all" on public.routines;
create policy "routines_owner_all" on public.routines
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "workout_logs_owner_all" on public.workout_logs;
create policy "workout_logs_owner_all" on public.workout_logs
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "measurements_owner_all" on public.measurements;
create policy "measurements_owner_all" on public.measurements
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_settings_owner_all" on public.user_settings;
create policy "user_settings_owner_all" on public.user_settings
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Performance-Indizes
create index if not exists idx_workout_logs_user_start on public.workout_logs (user_id, start_time desc);
create index if not exists idx_measurements_user_date on public.measurements (user_id, measure_date desc);

-- Explizite Rollen-Rechte (erforderlich bei neueren Supabase-Projekten)
-- Nur eingeloggte Benutzer ("authenticated") dürfen zugreifen – und dank RLS
-- ausschließlich auf ihre eigenen Zeilen (auth.uid() = user_id).
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.exercises,
  public.routines,
  public.workout_logs,
  public.measurements,
  public.user_settings
to authenticated;

revoke all on
  public.exercises,
  public.routines,
  public.workout_logs,
  public.measurements,
  public.user_settings
from anon;
