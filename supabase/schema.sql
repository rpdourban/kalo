-- Kalo — Schema PostgreSQL para Supabase
-- Executar no SQL Editor do projeto Supabase

create extension if not exists "pgcrypto";

-- 1. Perfis e metas dos utilizadores
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text default 'Utilizador',
  sex text check (sex in ('male', 'female')) default 'male',
  age integer default 28,
  height_cm integer default 176,
  current_weight_kg numeric(5,2) default 74.8,
  target_weight_kg numeric(5,2) default 71.0,
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active')) default 'moderate',
  goal_type text check (goal_type in ('lose', 'maintain', 'gain')) default 'lose',
  base_kcal_goal integer default 1985,
  carbs_goal_g integer default 174,
  protein_goal_g integer default 130,
  fat_goal_g integer default 58,
  water_goal_ml integer default 2880,
  caffeine_limit_mg integer default 400,
  rollover_unused_kcal boolean default true,
  add_burned_kcal boolean default true,
  fasting_target_hours integer default 16,
  streak_days integer default 1,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Refeições registadas (foto, voz ou texto)
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_date date not null default current_date,
  logged_at timestamptz not null default now(),
  title text not null,
  accent_color text default '#f59e0b',
  kcal integer not null default 0,
  carbs_g numeric(6,1) not null default 0,
  fat_g numeric(6,1) not null default 0,
  protein_g numeric(6,1) not null default 0,
  explanation text,
  photo_url text,
  source text check (source in ('photo', 'voice', 'text', 'pantry')) default 'photo',
  is_favorite boolean default false,
  created_at timestamptz default now()
);

-- 3. Ingredientes detalhados de cada refeição
create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  name text not null,
  grams integer not null default 100,
  kcal integer not null default 0,
  carbs_g numeric(6,1) not null default 0,
  fat_g numeric(6,1) not null default 0,
  protein_g numeric(6,1) not null default 0
);

-- 4. Registo de bebidas (hidratação e cafeína)
create table if not exists public.drink_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_date date not null default current_date,
  logged_at timestamptz not null default now(),
  name text not null,
  volume_ml integer not null,
  hydration_efficiency numeric(4,2) not null default 1.0,
  caffeine_mg integer not null default 0,
  color text default '#38bdf8'
);

-- 5. Registo de peso
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_date date not null default current_date,
  weight_kg numeric(5,2) not null,
  created_at timestamptz default now(),
  unique (user_id, logged_date)
);

-- 6. Atividade física e calorias queimadas
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_date date not null default current_date,
  steps integer not null default 0,
  workout_name text,
  workout_minutes integer default 0,
  burned_kcal integer not null default 0,
  created_at timestamptz default now(),
  unique (user_id, logged_date)
);

-- 7. Sessões de jejum intermitente
create table if not exists public.fasting_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  target_hours integer not null default 16,
  completed boolean default false
);

-- Índices para consultas rápidas por utilizador e data
create index if not exists idx_meals_user_date on public.meals(user_id, logged_date desc);
create index if not exists idx_drinks_user_date on public.drink_logs(user_id, logged_date desc);
create index if not exists idx_weights_user_date on public.weight_logs(user_id, logged_date desc);
create index if not exists idx_activity_user_date on public.activity_logs(user_id, logged_date desc);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;
alter table public.drink_logs enable row level security;
alter table public.weight_logs enable row level security;
alter table public.activity_logs enable row level security;
alter table public.fasting_sessions enable row level security;

create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own meals" on public.meals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own meal items" on public.meal_items
  for all using (
    exists (
      select 1 from public.meals m
      where m.id = meal_items.meal_id and m.user_id = auth.uid()
    )
  );

create policy "Users manage own drinks" on public.drink_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own weights" on public.weight_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own activity" on public.activity_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own fasting" on public.fasting_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Bucket privado para fotos das refeições
insert into storage.buckets (id, name, public)
values ('meal-photos', 'meal-photos', false)
on conflict (id) do nothing;

create policy "Users upload own meal photos" on storage.objects
  for insert with check (
    bucket_id = 'meal-photos' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users read own meal photos" on storage.objects
  for select using (
    bucket_id = 'meal-photos' and auth.uid()::text = (storage.foldername(name))[1]
  );
