-- ============================================================
-- MOVA — Esquema de base de datos
-- Ejecutar en Supabase SQL Editor
-- ============================================================

-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- ── USERS ────────────────────────────────────────────────────
-- Supabase Auth maneja la tabla auth.users automáticamente.
-- Creamos un perfil público vinculado a ella.
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique not null,
  full_name   text,
  avatar_url  text,
  timezone    text default 'America/Mexico_City',
  -- Gamificación
  xp          integer not null default 0,
  level       integer not null default 1,
  total_streak integer not null default 0,
  longest_streak integer not null default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ── HABITS ───────────────────────────────────────────────────
create table if not exists public.habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null,
  description text,
  icon        text default '⭐',
  color       text default '#2DD4A7',
  category    text not null default 'General'
              check (category in ('Salud','Mente','Fitness','Trabajo','Social','General')),
  frequency   text not null default 'daily'
              check (frequency in ('daily','weekdays','weekends','custom')),
  -- Para frecuencia custom: array de días [0=Dom, 1=Lun, ..., 6=Sáb]
  frequency_days integer[] default '{1,2,3,4,5,6,7}',
  reminder_time  time,
  is_active   boolean not null default true,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ── HABIT LOGS ───────────────────────────────────────────────
-- Registro de cada vez que un usuario completa un hábito
create table if not exists public.habit_logs (
  id          uuid primary key default gen_random_uuid(),
  habit_id    uuid not null references public.habits(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  completed_at date not null default current_date,
  note        text,
  -- Evitar duplicados: un hábito solo puede marcarse una vez por día
  unique (habit_id, completed_at)
);

-- ── STREAKS ──────────────────────────────────────────────────
-- Racha actual por hábito (se actualiza con triggers)
create table if not exists public.habit_streaks (
  id              uuid primary key default gen_random_uuid(),
  habit_id        uuid not null references public.habits(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  current_streak  integer not null default 0,
  longest_streak  integer not null default 0,
  last_completed  date,
  unique (habit_id)
);

-- ── BADGES ───────────────────────────────────────────────────
create table if not exists public.badges (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text,
  icon        text not null,
  xp_reward   integer not null default 50,
  condition   jsonb  -- { "type": "streak", "value": 7 }
);

create table if not exists public.user_badges (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  badge_id    uuid not null references public.badges(id),
  earned_at   timestamptz default now(),
  unique (user_id, badge_id)
);

-- ── CHALLENGES ───────────────────────────────────────────────
create table if not exists public.challenges (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  icon        text default '🏆',
  duration_days integer not null,
  xp_reward   integer not null default 200,
  is_active   boolean not null default true,
  created_at  timestamptz default now()
);

create table if not exists public.user_challenges (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id),
  started_at   timestamptz default now(),
  completed_at timestamptz,
  progress     integer not null default 0,
  status       text not null default 'active'
               check (status in ('active','completed','failed')),
  unique (user_id, challenge_id)
);

-- ── ÍNDICES ──────────────────────────────────────────────────
create index if not exists idx_habits_user_id on public.habits(user_id);
create index if not exists idx_habit_logs_user_date on public.habit_logs(user_id, completed_at);
create index if not exists idx_habit_logs_habit_id on public.habit_logs(habit_id);
create index if not exists idx_habit_streaks_habit on public.habit_streaks(habit_id);

-- ── ROW LEVEL SECURITY ───────────────────────────────────────
alter table public.profiles       enable row level security;
alter table public.habits         enable row level security;
alter table public.habit_logs     enable row level security;
alter table public.habit_streaks  enable row level security;
alter table public.user_badges    enable row level security;
alter table public.user_challenges enable row level security;

-- Políticas: cada usuario solo puede ver y modificar sus propios datos
create policy "profiles: own data" on public.profiles
  for all using (auth.uid() = id);

create policy "habits: own data" on public.habits
  for all using (auth.uid() = user_id);

create policy "habit_logs: own data" on public.habit_logs
  for all using (auth.uid() = user_id);

create policy "habit_streaks: own data" on public.habit_streaks
  for all using (auth.uid() = user_id);

create policy "user_badges: own data" on public.user_badges
  for all using (auth.uid() = user_id);

create policy "user_challenges: own data" on public.user_challenges
  for all using (auth.uid() = user_id);

-- Badges y challenges son públicos (solo lectura)
create policy "badges: public read" on public.badges
  for select using (true);

create policy "challenges: public read" on public.challenges
  for select using (is_active = true);

-- ── TRIGGERS ─────────────────────────────────────────────────
-- Auto-actualizar updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger habits_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-crear perfil cuando un usuario se registra en Supabase Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── SEED: Badges iniciales ────────────────────────────────────
insert into public.badges (slug, name, description, icon, xp_reward, condition) values
  ('first_habit',    'Primer paso',     'Creaste tu primer hábito',           '⚡', 20,  '{"type":"habits_created","value":1}'),
  ('streak_7',       'En llamas',       'Mantuviste una racha de 7 días',      '🔥', 50,  '{"type":"streak","value":7}'),
  ('streak_21',      'Zen Master',      'Mantuviste una racha de 21 días',     '🧘', 150, '{"type":"streak","value":21}'),
  ('streak_30',      'Diamante',        'Mantuviste una racha de 30 días',     '💎', 300, '{"type":"streak","value":30}'),
  ('streak_60',      'Campeón',         'Mantuviste una racha de 60 días',     '🏆', 600, '{"type":"streak","value":60}'),
  ('early_bird',     'Madrugador',      '7 check-ins antes de las 8am',        '🌅', 75,  '{"type":"early_checkins","value":7}'),
  ('completionist',  'Perfeccionista',  'Completaste todos los hábitos un día','⭐', 100, '{"type":"perfect_day","value":1}')
on conflict (slug) do nothing;

-- ── SEED: Challenges iniciales ────────────────────────────────
insert into public.challenges (title, description, icon, duration_days, xp_reward) values
  ('30 días de ejercicio',         'Haz ejercicio todos los días durante 30 días',           '🏃', 30, 500),
  ('Meditación matutina 21 días',  'Medita cada mañana durante 21 días consecutivos',         '🧘', 21, 350),
  ('Hidratación perfecta 7 días',  'Bebe 2L de agua diariamente durante una semana',          '💧',  7, 100),
  ('Leer 20 páginas — 14 días',    'Lee al menos 20 páginas cada día durante 2 semanas',      '📚', 14, 200)
on conflict do nothing;