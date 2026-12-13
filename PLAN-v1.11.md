# PLAN v1.11 — Supabase: настоящий вход и записи в базе

**Версия:** 1.11 (план)
**Дата:** 10 декабря 2026
**Статус:** реализован; части 1 (клиент, `.env.example`, SQL) и 2 (вход, регистрация, сброс пароля, `useEntries`) выполнены 13.12.2026; ручная проверка по §11 — за пользователем
**Связанные документы:** [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN.md](DESIGN.md)

## 1. Цель и границы

Заменить учебную имитацию входа и хранение в `localStorage` на Supabase:

- настоящая регистрация и вход по почте и паролю (Supabase Auth);
- восстановление пароля: «Забыл пароль» → письмо → экран нового пароля;
- записи дневника — в таблице Postgres;
- у каждого пользователя видны и изменяются только его записи (RLS);
- интерфейс, тексты и сценарий меняются **только там, где это неизбежно** из-за смены «почта вместо логина» (см. §9).

Вне этого плана: смена дизайна, новые продуктовые экраны, офлайн, синхронизация между вкладками, соцвходы, смена почты. Подтверждение почты при регистрации сейчас выключено, но архитектура его не блокирует: `signUp` уже обрабатывает вариант «сессии нет, письмо отправлено» (см. §6).

Ключевые требования заказчика:

- URL проекта и публичный (publishable) ключ лежат только в локальном `.env`;
- в репозиторий попадает только `.env.example` с пустыми значениями;
- `.env` должен быть в `.gitignore`;
- ключи не пересылаются в чат и не попадают в код.

## 2. Как меняется путь данных (кратко)

```
Было:
  LoginScreen → checkCredentials(MOCK) → localStorage daylog.auth.v1
  useEntries  → loadEntries/writeEntries → localStorage daylog.entries.v1

Станет:
  LoginScreen → supabase.auth.signInWithPassword / signUp
              → сессия Supabase (localStorage под ключом sb-<ref>-auth-token, ставит библиотека)
  App         → getSession() + onAuthStateChange
  useEntries  → entriesApi (PostgREST) → таблица public.entries
              → RLS: auth.uid() = user_id

  Восстановление пароля:
  LoginScreen «Забыл пароль» → resetPasswordForEmail(email, { redirectTo })
    └── письмо → ссылка с токеном → приложение
          └── onAuthStateChange: PASSWORD_RECOVERY → экран «Новый пароль»
                └── updateUser({ password }) → обычная сессия → DiaryApp
```

Источник истины — база. React-состояние `entries` остаётся кэшем для отрисовки, но больше не пишется в `localStorage` целиком.

## 3. Структура таблицы записей

Таблица `public.entries`, одна строка — одна запись дня (модель из ARCHITECTURE §4.1 сохраняется, добавляется `user_id`).

| Колонка | Тип | Ограничения | Соответствие модели |
|---|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` | `id` |
| `user_id` | `uuid` | `not null`, `references auth.users(id) on delete cascade` | владелец (новое) |
| `date` | `date` | `not null` | `date` (`YYYY-MM-DD`) |
| `text` | `text` | `not null`, непустой после `btrim`, ≤ 600 | `text` |
| `difference` | `text` | `not null default ''`, ≤ 140 | `difference` |
| `mood` | `text` | `null` или `good` \| `ok` \| `hard` | `mood` |
| `created_at` | `timestamptz` | `not null default now()` | `createdAt` |
| `updated_at` | `timestamptz` | `not null default now()`, обновляется триггером | `updatedAt` |

Ограничения:

- `unique (user_id, date)` — правило «одна запись на календарный день **у пользователя**» на уровне БД, а не только в коде. Нужен для `upsert(onConflict: 'user_id,date')`.
- `check (char_length(btrim(text)) > 0)` — пустой/пробельный текст не сохранится.
- `check (char_length(text) <= 600)`, `check (char_length(difference) <= 140)` — дублируют лимиты полей.
- `check (mood is null or mood in ('good','ok','hard'))`.
- `on delete cascade` — при удалении пользователя его записи удаляются.

Служебная таблица (нужна только для демо-данных и флага «демо уже подсевалось»):

| Колонка | Тип | Назначение |
|---|---|---|
| `id` | `uuid` PK → `auth.users(id)` | владелец профиля |
| `demo_seeded` | `boolean not null default false` | демо уже вставлялось этому пользователю |
| `created_at` | `timestamptz default now()` | служебное |

Строка профиля создаётся триггером при регистрации, клиент её только читает и обновляет флаг.

**Альтернатива без второй таблицы:** хранить флаг в метаданных пользователя (`auth.users.raw_user_meta_data`) и менять через `supabase.auth.updateUser({ data: { demo_seeded: true } })`. Меньше SQL, но флаг в метаданных — суррогат, и его может поменять сам пользователь. Рекомендуется таблица `profiles`.

## 4. Правила доступа (RLS)

На обеих таблицах `enable row level security`. Политики — только для роли `authenticated`, все опираются на `auth.uid()`.

`public.entries`:

| Операция | Политика | Условие |
|---|---|---|
| SELECT | `entries_select_own` | `using (auth.uid() = user_id)` |
| INSERT | `entries_insert_own` | `with check (auth.uid() = user_id)` |
| UPDATE | `entries_update_own` | `using (auth.uid() = user_id) with check (auth.uid() = user_id)` |
| DELETE | `entries_delete_own` | `using (auth.uid() = user_id)` |

Дополнительно в UPDATE — `with check` с тем же условием: нельзя «переписать» запись на другого пользователя.

`public.profiles`:

| Операция | Политика | Условие |
|---|---|---|
| SELECT | `profiles_select_own` | `using (auth.uid() = id)` |
| UPDATE | `profiles_update_own` | `using (auth.uid() = id) with check (auth.uid() = id)` |
| INSERT | нет политики | строка создаётся триггером `security definer` |

Явно снимаем права с `anon` и выдаём нужные `authenticated`:

```sql
revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;
revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;
```

Публичный ключ (publishable, в прежних версиях панели — anon) лежит в браузере и потому считается публичным; защита данных — только в RLS, а не в секретности ключа. Ключ `service_role` / `secret` в клиент не попадает никогда.

## 5. SQL-скрипт для SQL Editor

Выполнять целиком, один раз, в Supabase → SQL Editor. Скрипт идемпотентен: повторный запуск не ломает существующие объекты (кроме пересоздания политик и триггеров, что безопасно).

```sql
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
```

Проверка после запуска (SQL Editor):

```sql
select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename in ('entries', 'profiles');
-- ожидаем rowsecurity = true для обеих

select polname, cmd from pg_policies where schemaname = 'public';
```

## 6. Что сделать руками в панели Supabase

1. **Создать проект** (New project): имя, регион, пароль базы — сохранить пароль отдельно.
2. **Authentication → Providers → Email:** провайдер включён (по умолчанию). **Confirm email — выключить** (согласовано). Тогда после регистрации сессия создаётся сразу. Код всё равно обрабатывает вариант «сессии нет»: показывает «Проверьте почту и подтвердите аккаунт», так что включить подтверждение позже можно без переделки.
3. **Authentication → URL Configuration:** обязательно для восстановления пароля.
   - Site URL: `http://127.0.0.1:5173`;
   - Redirect URLs: `http://127.0.0.1:5173`, `http://127.0.0.1:5173/**`, `http://localhost:5173/**`.
   - Именно сюда ведёт ссылка из письма о сбросе пароля (`redirectTo`). Для локальной разработки хватает этих адресов; при публикации добавить боевой домен.
4. **Authentication → Email Templates → Reset password:** шаблон по умолчанию подходит (ссылка `{{ .ConfirmationURL }}`). Менять текст не нужно. Если письмо не приходит — смотреть Authentication → Rate Limits и спам.
   **Важно про почту:** встроенный SMTP Supabase имеет жёсткие лимиты (несколько писем в час) и плохую доставляемость. Для учебного проекта это приемлемо; если понадобится надёжно — подключить свой SMTP в Project Settings → Auth → SMTP.
5. **Authentication → Sign In / Providers:** политику паролей оставить по умолчанию (минимум 6 символов) — код проверяет то же и показывает подсказку.
6. **SQL Editor → New query:** вставить скрипт из §5 и нажать Run. Проверить вывод из §5.
7. **Project Settings → API:** скопировать **Project URL** и **publishable key** (в старых проектах он же anon public). Вставить их в локальный файл `.env` в корне проекта:
   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
   ```
   Писать значения только у себя; в чат не отправлять.
8. **Не копировать** `service_role` / `secret` ключ. Он не нужен клиенту и обходит RLS.
9. **Table Editor:** после первого входа убедиться, что в `public.entries` появились строки с твоим `user_id`, а в `public.profiles` — строка с `demo_seeded = true`.
10. **Проверка изоляции:** создать второй аккаунт (другая почта), войти в приложение и убедиться, что записей первого аккаунта не видно.
11. **Проверка сброса пароля:** нажать «Забыл пароль», получить письмо, перейти по ссылке — должен открыться экран «Новый пароль», после сохранения — дневник. Если ссылка ведёт на пустую страницу или на `localhost` вместо `127.0.0.1`, поправить Redirect URLs (п. 3).

## 7. Переменные окружения и `.gitignore`

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` — читаются Vite из `.env` в корне на этапе сборки (`import.meta.env`), доступны в браузере. Publishable-ключ — замена anon-ключа из прежних версий панели.
- Новый файл `.env.example` — только имена переменных с пустыми значениями:
  ```
  VITE_SUPABASE_URL=
  VITE_SUPABASE_PUBLISHABLE_KEY=
  ```
- `.env` создаёт пользователь, в репозиторий он не попадает.
- **Сейчас `.env` в `.gitignore` отсутствует.** Добавить:
  ```
  .env
  .env.local
  .env.*.local
  ```
- В `src/lib/supabase.js` — проверка: если переменных нет, приложение не падает с невнятной ошибкой, а показывает понятное сообщение (см. §9).
- Git-репозитория в папке проекта сейчас нет; правило в `.gitignore` всё равно нужно, чтобы файл не уехал при `git init`.

## 8. Какие файлы изменятся

### Новые

| Файл | Назначение |
|---|---|
| `src/lib/supabase.js` | `createClient(import.meta.env.VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY)`, флаг «не настроено», аккуратный экспорт. `detectSessionInUrl` оставить включённым (по умолчанию) — без него ссылка из письма о сбросе не создаст сессию восстановления |
| `src/lib/entriesApi.js` | Все запросы к `public.entries`: список, upsert по `(user_id, date)`, удаление по `id`, удаление всех, массовая вставка демо; маппинг `snake_case ↔ camelCase`; нормализация ответа; функция `toEntry(row)` |
| `src/lib/profilesApi.js` | Чтение и обновление `demo_seeded` (можно объединить с `entriesApi.js`, если строк немного) |
| `src/components/ResetPasswordScreen.jsx` | Экран «Новый пароль»: два поля (пароль и повтор), проверка совпадения и длины, кнопка «Сохранить пароль», ошибка, состояние отправки. Тот же `auth-card`, шапка и свечение, что у `LoginScreen` (DESIGN §13) |
| `.env.example` | Пустые `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `PLAN-v1.11.md` | Этот план |

### Изменяются

| Файл | Что меняется |
|---|---|
| `package.json` | `+ @supabase/supabase-js` (runtime-зависимость) |
| `src/lib/auth.js` | Вместо `MOCK_CREDENTIALS/checkCredentials` — тонкая обёртка над `supabase.auth`: `signIn(email, password)`, `signUp(email, password)`, `signOut()`, `getSession()`, `onAuthChange(cb)`, `requestPasswordReset(email)`, `updatePassword(password)`, маппинг ошибок Supabase в русские тексты. `readSession/writeSession/clearSession` и `daylog.auth.v1` удаляются |
| `src/hooks/useAuth.js` | Асинхронное восстановление сессии (`getSession()` + подписка `onAuthStateChange`), состояние `loading`, `login`, `register`, `logout`, `error`. Дополнительно: `requestReset` (отправка письма), `setNewPassword`, флаг `recovery` — включается по событию `PASSWORD_RECOVERY` из ссылки в письме. `sessionSaved` удаляется |
| `src/App.jsx` | Пока сессия восстанавливается — ничего не рендерить (без вспышки `LoginScreen`); при `recovery` показывает `ResetPasswordScreen` **до** `DiaryApp`, даже если сессия восстановления уже есть; передаёт `onRegister` и `onForgotPassword` |
| `src/components/LoginScreen.jsx` | Поле «Имя пользователя» → «Почта» (`type="email"`, `autoComplete="email"`); три режима в одной карточке: вход, регистрация (переключатель «Создать аккаунт»), запрос сброса («Забыл пароль»); состояние отправки, новые тексты ошибок и подтверждений; удаляются подпись «Учебная имитация…» и подсказка «Демо-доступ: demo / demo1234» |
| `src/hooks/useEntries.js` | Больше не читает и не пишет `localStorage`. Получает `userId`; при монтировании грузит записи из БД (`loading`, `loadError`), при первом входе подсевает демо, если `profiles.demo_seeded = false`; `upsertEntry/deleteEntry/clearAll` — асинхронные вызовы `entriesApi` с обновлением состояния после ответа; ошибки записи → баннер |
| `src/components/DiaryApp.jsx` | Прокидывает `userId` в `useEntries`, учитывает `loading` (не показывает «Пока пусто», пока идёт загрузка), в шапке вместо `user.username` — почта или её часть до `@` |
| `src/components/StorageNotice.jsx` | Убирается ветка про `localStorage`/`sessionSaved`; остаётся баннер с новыми текстами: «Не удалось загрузить записи» / «Не удалось сохранить изменения. Проверьте подключение» |
| `src/lib/demoData.js` | Те же 14 демо-записей, но без фиксированных `demo-N` id — id генерирует база; функция возвращает данные для массовой вставки |
| `src/components/TodayTab.jsx`, `src/components/HistoryTab.jsx` | `handleSubmit` становится асинхронным: режим правки закрывается после успешного сохранения, а не сразу |
| `src/components/EntryForm.jsx` | Локальный флаг отправки: кнопка блокируется, пока идёт запрос (текст кнопки не меняется), ошибка сохранения выводится тем же `form-error` |
| `vite.config.js` | Изменений не требуется (Vite читает `.env` сам) |
| `.gitignore` | `+ .env`, `.env.local`, `.env.*.local` |

### Удаляются

| Файл | Причина |
|---|---|
| `src/lib/storage.js` | Ключи `daylog.entries.v1`, `daylog.seeded.v1`, `daylog.entries.v1.backup` больше не используются |
| ключ `daylog.auth.v1` | Сессией управляет Supabase |

### Что не меняется

- Визуальный стиль, `DESIGN.md` по существу (кроме §13 и правила 17 — см. §10).
- Раскладка, вкладки, карточки, стикеры, диалоги, лимиты полей, дата и полночь.
- Модель записи (кроме технических `id`/`user_id` в БД).

## 9. Минимальные изменения интерфейса (неизбежные)

Вход по почте вместо логина и регистрация физически не влезают в текущий экран без правок текста. Минимум:

| Было | Станет | Почему |
|---|---|---|
| «Имя пользователя» | «Почта» | Supabase Auth работает с email |
| «Демо-доступ: demo / demo1234» | удалить | аккаунта `demo` больше нет |
| «Учебная имитация входа: данные никуда не отправляются.» | удалить или заменить на нейтральное «Войдите, чтобы открыть свой дневник.» | данные теперь отправляются в Supabase |
| «Неверное имя пользователя или пароль» | «Неверная почта или пароль» | поле другое |
| — | текстовая ссылка «Забыл пароль» под полем пароля | восстановление пароля |
| — | режим «Восстановление пароля»: заголовок, поле «Почта», кнопка «Отправить ссылку», ссылка «Назад ко входу» | без него не запросить письмо |
| — | «Если почта зарегистрирована, мы отправили ссылку для сброса пароля.» | не раскрывать, есть ли такой аккаунт |
| — | кнопка/переключатель «Зарегистрироваться» + «Уже есть аккаунт? Войти» | без этого нет регистрации |
| — | «Не удалось сохранить изменения. Попробуйте ещё раз.» | сетевые ошибки |
| — | «Проверьте почту и подтвердите аккаунт» | только если подтверждение почты включено |
| — | экран «Новый пароль»: поля «Новый пароль» и «Повторите пароль», кнопка «Сохранить пароль» | ссылка из письма должна привести к смене пароля |
| — | ссылка «Вернуться ко входу» на экране нового пароля | выйти из режима восстановления, если ссылка устарела |

Вход и регистрация — переключатель режимов в одной карточке: под кнопкой «Войти» текстовая ссылка «Создать аккаунт»; в режиме регистрации заголовок «Регистрация», кнопка «Зарегистрироваться», ссылка «Уже есть аккаунт? Войти». Сброс пароля — третий режим той же карточки; экран нового пароля — отдельный компонент с тем же `auth-card`. Новых цветов, иконок и иллюстраций нет; поля, кнопки и ошибки — по DESIGN §10, §13.

Шапка приложения: вместо `demo` показывать почту (на 320 px длинная почта может не влезть — показывать часть до `@`).

## 10. Документы к обновлению после реализации

- `PRD.md`: §1 (допущения), §2 (сценарий входа и сброса пароля), §3 (экран входа, регистрация, восстановление, новый пароль), §4 (функция 9 и новая функция сброса), §5 (убрать «настоящие аккаунты» из исключений; сброс пароля — в составе), §6 (хранение: Supabase вместо `localStorage`), §7 (стек, структура, вход), §8 (проверки), новая запись в §9; версия 1.11.
- `ARCHITECTURE.md`: §1, §3 (таблица слоёв), §4 (модель + `user_id`), §5 (схема 1 — таблицы БД), §7 (вход через Supabase + восстановление пароля и событие `PASSWORD_RECOVERY`), §8 (состояние), §9 (жизненный цикл: чтение из БД, демо, ошибки), §10 (ограничения, лимиты писем), новая схема «вход, RLS и сброс пароля».
- `DESIGN.md`: §13 (тексты экрана входа, регистрация, «Забыл пароль», экран нового пароля), §15 правило 17 (вместо mock-входа — Supabase Auth); остальной стиль не меняется.

## 11. Проверки результата

1. **Регистрация и вход.** Новая почта + пароль → «Зарегистрироваться» → попадаешь на «Сегодня». `F5` → остаёшься внутри, экран входа не мелькает. «Выйти» → экран входа; повторный вход той же парой → те же записи.
2. **Запись и правка.** Заполнить текст, отличие, стикер → «Сохранить» → карточка; `F5` → запись на месте. «Редактировать» → изменить → «Сохранить» → в истории одна запись за дату.
3. **Разделение пользователей.** Второй аккаунт видит пустой дневник и свои демо-записи, но не записи первого. В Table Editor у строк разные `user_id`.
4. **Демо и очистка.** На новом аккаунте в истории 14 демо-записей; «Очистить всё» → лента пуста; `F5` → демо не возвращается (`profiles.demo_seeded = true`).
5. **Сброс пароля.** «Забыл пароль» → письмо приходит (проверить спам) → ссылка открывает приложение на экране «Новый пароль», а не дневник → новый пароль сохраняется → вход старым паролем не проходит, новым проходит. Ссылка повторно не работает. Если подтверждение почты позже включат, сброс продолжает работать.
6. **Защита на уровне БД.** Из консоли браузера запрос `select` без фильтра по `user_id` возвращает только свои строки; попытка `insert` с чужим `user_id` отклоняется RLS.
7. **Сборка.** `vite build` проходит; `.env` отсутствует в списке файлов репозитория (`git status` / `git check-ignore -v .env`).

## 12. Согласованные решения

1. **UI регистрации:** переключатель режимов внутри карточки входа.
2. **Демо-данные:** сохранить — 14 записей новому аккаунту, флаг в `profiles.demo_seeded`.
3. **Подтверждение почты:** сейчас выключено; код обрабатывает и вариант «письмо отправлено», поэтому включить позже можно без переделки.
4. **Восстановление пароля:** входит в объём — «Забыл пароль», письмо, экран нового пароля. Redirect URL настраиваются в панели (§6, п. 3).
5. **Перенос старых записей из `localStorage`:** не переносить, чистая миграция.
6. **Имя в шапке:** часть почты до `@`, чтобы строка не ломалась на 320 px.
7. **Имя переменной окружения:** `VITE_SUPABASE_PUBLISHABLE_KEY` вместо anon-ключа (подтверждено 13.12.2026). Publishable-ключ — актуальное имя того же публичного ключа в панели Supabase.

Осталось подтвердить только одно: пункт 3 — если включать подтверждение почты, понадобится свой SMTP (встроенный лимитирован), но на план и код это не влияет.
