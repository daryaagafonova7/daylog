-- Схема Supabase для «Дневника воспоминаний» (PLAN-v1.11, §3–§5).
-- Выполнять целиком один раз в Supabase → SQL Editor.
-- Скрипт идемпотентен: повторный запуск не ломает существующие объекты.
-- gen_random_uuid() встроен в Postgres 13+ (Supabase), расширение не требуется.

-- 1. Записи дневника ---------------------------------------------------------

create table if not exists public.entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  date        date not null,
  text        text not null,
  difference  text not null default '',
  mood        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint entries_user_date_key unique (user_id, date),
  constraint entries_text_not_blank check (char_length(btrim(text)) > 0),
  constraint entries_text_length check (char_length(text) <= 600),
  constraint entries_difference_length check (char_length(difference) <= 140),
  constraint entries_mood_check check (mood is null or mood in ('good', 'ok', 'hard'))
);

-- 2. updated_at обновляется на сервере ---------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists entries_set_updated_at on public.entries;
create trigger entries_set_updated_at
before update on public.entries
for each row execute function public.set_updated_at();

-- 3. RLS для записей ---------------------------------------------------------

alter table public.entries enable row level security;

drop policy if exists entries_select_own on public.entries;
create policy entries_select_own on public.entries
for select to authenticated
using (auth.uid() = user_id);

drop policy if exists entries_insert_own on public.entries;
create policy entries_insert_own on public.entries
for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists entries_update_own on public.entries;
create policy entries_update_own on public.entries
for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists entries_delete_own on public.entries;
create policy entries_delete_own on public.entries
for delete to authenticated
using (auth.uid() = user_id);

revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;

-- 4. Профиль пользователя (флаг демо-данных) ---------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  demo_seeded boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
for select to authenticated
using (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

-- 5. Автосоздание профиля при регистрации ------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- существующие пользователи (если уже регистрировались до скрипта)
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- 6. Проверка после запуска (при желании выполнить отдельно) ------------------
--
-- select tablename, rowsecurity from pg_tables
-- where schemaname = 'public' and tablename in ('entries', 'profiles');
-- ожидаем rowsecurity = true для обеих таблиц
--
-- select polname, cmd from pg_policies where schemaname = 'public';
