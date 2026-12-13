# Архитектура: Дневник воспоминаний

**Версия:** 1.4
**Дата:** 13 декабря 2026
**Статус:** актуально; описывает реализацию v1.11 (Supabase Auth, Postgres и RLS), локальные тесты Vitest из v1.12 и CI/публикацию на GitHub Pages из v1.13
**Связанные документы:** [PRD.md](PRD.md), [DESIGN.md](DESIGN.md), [PLAN-v1.11.md](PLAN-v1.11.md), [PLAN-tests.md](PLAN-tests.md), [PLAN-deploy.md](PLAN-deploy.md), [README.md](README.md)

---

## 1. Назначение и границы

«Дневник воспоминаний» — веб-приложение: один момент дня, необязательное отличие и необязательный стикер настроения.

Текущая реализация:

- рассчитана на нескольких пользователей: у каждого свой аккаунт (почта и пароль) и свои записи;
- использует Supabase: Auth, Postgres, PostgREST и RLS;
- не хранит записи в браузере — там лежит только сессия, которой управляет библиотека Supabase;
- имеет один маршрут `/` и две вкладки — «Сегодня» и «История»;
- не содержит роутера, менеджера состояния и date-lib;
- не поддерживает офлайн и синхронизацию между вкладками в реальном времени.

---

## 2. Стек и точка входа

**Стек:** React 19, Vite 7, JavaScript (`.jsx`/`.js`), shadcn/ui, Radix UI, Tailwind CSS 4, `@supabase/supabase-js` 2.x; тесты — Vitest, jsdom и Testing Library.

Цепочка запуска:

```
index.html
  └── src/main.jsx
        └── src/App.jsx
              ├── null                  — пока восстанавливается сессия
              ├── ResetPasswordScreen   — ссылка из письма о сбросе
              ├── LoginScreen           — сессии нет
              └── DiaryApp              — сессия есть
```

`src/main.jsx` монтирует `App` в `#root`. `App` через `useAuth` ждёт `getSession()` и подписку на `onAuthStateChange`; пока идёт восстановление, ничего не рендерит, чтобы не мелькал экран входа. `DiaryApp` создаёт стейт записей через `useEntries(user.id)` и передаёт его вкладкам.

### Сборка и публикация

| Параметр | Локально | GitHub Actions / Pages |
|---|---|---|
| Команда сборки | `pnpm build` | `pnpm build` |
| Папка | `dist/` | `dist/` |
| `base` | `/` (по умолчанию) | `/daylog/` через `DAYLOG_BASE` |
| Переменные Supabase | `.env.local` | repository Variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Публикация | нет | `actions/deploy-pages`, только push в `main` после тестов и сборки |

Публичный адрес: https://daryaagafonova7.github.io/daylog/. Workflow — `.github/workflows/ci-cd.yml`; после deploy job `Smoke (Playwright)` (`pnpm test:smoke`, тесты в `tests/smoke/`) проверяет опубликованный сайт тестовым аккаунтом из секретов.

---

## 3. Части приложения

| Слой | Файлы | Ответственность |
|---|---|---|
| Точка входа | `index.html`, `src/main.jsx` | HTML-каркас, монтирование React |
| Каркас | `src/App.jsx` | Загрузка сессии, выбор экрана, режим восстановления пароля |
| Основное приложение | `src/components/DiaryApp.jsx` | Шапка с почтой и «Выйти», свечение, вкладки, текущая дата, таймер полуночи |
| Вход | `src/components/LoginScreen.jsx` | Три режима: вход, регистрация, запрос сброса пароля |
| Новый пароль | `src/components/ResetPasswordScreen.jsx` | Пароль и повтор, проверка, сохранение после ссылки из письма |
| Состояние входа | `src/hooks/useAuth.js` | Сессия, `loading`, `recovery`, вход/регистрация/выход, ошибки |
| Обёртка Auth | `src/lib/auth.js` | `signIn`, `signUp`, `signOut`, `getSession`, `onAuthChange`, сброс и смена пароля, русские тексты ошибок |
| Клиент Supabase | `src/lib/supabase.js` | `createClient` из переменных окружения, нормализация URL, флаг «не настроено» |
| Экран «Сегодня» | `src/components/TodayTab.jsx` | Дата, форма/карточка, подсказка «Заходи завтра», удаление |
| Экран «История» | `src/components/HistoryTab.jsx` | Лента, правка на месте, меню «Очистить всё», пустое состояние |
| Форма | `src/components/EntryForm.jsx` | Поля, лимиты, проверка, блокировка на время запроса, ошибка сохранения |
| Карточка | `src/components/EntryCard.jsx` | Отображение записи, стикер, «Редактировать»/«Удалить» |
| Настроение | `src/components/MoodPicker.jsx`, `MoodSticker.jsx` | Три SVG-стикера и их подписи |
| Диалоги | `src/components/ConfirmDialog.jsx` | Подтверждение удаления и очистки |
| Баннер | `src/components/StorageNotice.jsx` | Нейтральные сообщения об ошибках загрузки и сохранения |
| Состояние данных | `src/hooks/useEntries.js` | Загрузка, демо, сохранение, удаление, очистка, `loading` и ошибки |
| Запросы к базе | `src/lib/entriesApi.js`, `src/lib/profilesApi.js` | CRUD `entries`, флаг `demo_seeded`, маппинг snake_case ↔ camelCase |
| Схема базы | `supabase/schema.sql` | Таблицы, триггеры, RLS, права ролей |
| Дата | `src/lib/date.js` | Локальная дата `YYYY-MM-DD`, форматирование, «завтра» |
| Лимиты полей | `src/lib/entryLimits.js` | Константы 600/140, `trim` и проверка непустого текста |
| Ошибки Auth | `src/lib/authErrors.js` | Русские тексты ошибок Supabase Auth без импорта клиента |
| Тесты | `src/**/*.test.js(x)`, `vitest.config.js`, `test/setup.js` | Локальные unit/component-проверки без Supabase и ключей |
| CI/CD | `.github/workflows/ci-cd.yml` | Тесты и сборка на pull request; публикация `dist/` на GitHub Pages после push в `main` |
| Демо | `src/lib/demoData.js` | 14 демо-записей для массовой вставки |
| UI-кит | `src/components/ui/*.jsx` | Сгенерированные компоненты shadcn/ui |
| Стили | `src/styles.css` | Токены DESIGN, Tailwind, стикеры, карточки, свечение |

---

## 4. Модель данных

### 4.1 Запись дня (`Entry`)

| Поле приложения | Колонка Postgres | Тип | Ограничения | Назначение |
|---|---|---|---|---|
| `id` | `id` | `uuid` | PK, `default gen_random_uuid()` | Адресация записи |
| `userId` | `user_id` | `uuid` | `not null`, FK → `auth.users(id)` `on delete cascade` | Владелец |
| `date` | `date` | `date` | `not null`, `unique (user_id, date)` | Локальный календарный день |
| `text` | `text` | `text` | `not null`, непустой после `btrim`, ≤ 600 | «Что запомнилось» |
| `difference` | `difference` | `text` | `not null default ''`, ≤ 140 | «Чем день отличался» |
| `mood` | `mood` | `text` | `null` или `good` / `ok` / `hard` | Настроение дня |
| `createdAt` | `created_at` | `timestamptz` | `not null default now()` | Когда создана |
| `updatedAt` | `updated_at` | `timestamptz` | `not null default now()`, триггер | Когда сохранена |

Соответствие настроений:

| Код | Подпись |
|---|---|
| `good` | «Хорошо» |
| `ok` | «Всё ровно» |
| `hard` | «Тяжело» |
| `null` | стикер не выбран |

### 4.2 Профиль (`profiles`)

| Колонка | Тип | Назначение |
|---|---|---|
| `id` | `uuid` PK → `auth.users(id)` `on delete cascade` | Владелец |
| `demo_seeded` | `boolean not null default false` | Демо этому пользователю уже вставлялось |
| `created_at` | `timestamptz default now()` | Служебное |

Строку создаёт триггер `handle_new_user` (`security definer`) при регистрации. Клиент её только читает и обновляет `demo_seeded`; политики INSERT у клиента нет.

### 4.3 Обязательность и проверки

На уровне интерфейса:

- `text` обязателен: кнопка неактивна, пока после `trim()` не останется хотя бы один символ;
- `difference` и `mood` необязательны;
- длина текста ограничена 600 символами, отличия — 140 через `maxLength`;
- пароль при регистрации и смене — не короче 6 символов;
- адрес почты проверяется простым шаблоном до запроса к серверу.

На уровне базы те же правила продублированы:

- `unique (user_id, date)` — одна запись на день у пользователя;
- `check (char_length(btrim(text)) > 0)`;
- `check (char_length(text) <= 600)` и `check (char_length(difference) <= 140)`;
- `check (mood is null or mood in ('good','ok','hard'))`.

---

## 5. Схема 1. Таблицы и связи

```
auth.users (Supabase Auth)
│
├── 1:N ──► public.entries
│             ├── id          uuid PK
│             ├── user_id     uuid → auth.users(id) on delete cascade
│             ├── date        date
│             ├── text        text (≤ 600, непустой)
│             ├── difference  text (≤ 140, default '')
│             ├── mood        text | null
│             ├── created_at  timestamptz default now()
│             └── updated_at  timestamptz default now()
│             unique (user_id, date)
│             RLS: auth.uid() = user_id
│
└── 1:1 ──► public.profiles
              ├── id          uuid PK → auth.users(id) on delete cascade
              ├── demo_seeded boolean default false
              └── created_at  timestamptz default now()
              RLS: auth.uid() = id
```

Пояснения:

- одна запись — одна строка; `date` — естественный ключ в паре с `user_id`;
- при удалении пользователя его записи и профиль удаляются каскадом;
- «История» отдельно не хранится — это те же строки, отсортированные по `date`;
- `profiles` не связан с записями ссылками; это служебный флаг, а не доменная сущность.

Права:

```sql
revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;

revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;
```

Публичный (publishable) ключ лежит в браузере и потому не является секретом. Защита данных — только RLS. Ключ `service_role` / `secret` в клиент не попадает.

---

## 6. Схема 2. Путь сохранения записи

```
[Форма «Сегодня» или правка в истории]
  text, difference, mood
        │ «Сохранить»
        ▼
[EntryForm.handleSubmit]
  trim, проверка непустого текста
  pending = true, кнопка неактивна
        │ { text, difference, mood }
        ▼
[TodayTab / HistoryTab]
  + date: todayKey() или date редактируемой записи
        │
        ▼
[useEntries.upsertEntry]
        ▼
[entriesApi.saveEntry]
  supabase.from('entries').upsert(row, { onConflict: 'user_id,date' })
        ▼
[PostgREST → Postgres]
  RLS: INSERT with check auth.uid() = user_id
        UPDATE using / with check auth.uid() = user_id
  check-констрейнты длины и настроения
  триггер updated_at
        ▼
[строка возвращается клиенту]
        ▼
[useEntries]
  setEntries: заменить по date или добавить
  pending = false
        ▼
[интерфейс]
  TodayTab: карточка и «Заходи завтра»
  HistoryTab: одна запись за дату
```

Ключевое отличие от v1.10: форма закрывается и карточка обновляется **только после ответа сервера**. Ошибка оставляет форму открытой, показывает `form-error` и нейтральный баннер; состояние `entries` не меняется.

Загрузка при входе:

```
[DiaryApp]
  └── useEntries(user.id)
        ├── fetchEntries         → select ... eq user_id, order date desc
        ├── getProfile           → profiles.demo_seeded
        ├── seedDemoEntries      → upsert 14 строк, ignoreDuplicates
        ├── markDemoSeeded       → profiles.demo_seeded = true
        └── fetchEntries (если демо вставилось)
```

---

## 7. Вход, RLS и восстановление пароля

### 7.1 Вход и регистрация

| Часть | Где | Значение |
|---|---|---|
| Провайдер | Supabase Auth | Email + password |
| URL проекта | `.env.local`; на GitHub — Variables | `VITE_SUPABASE_URL` (без `/rest/v1`) |
| Публичный ключ | `.env.local`; на GitHub — Variables | `VITE_SUPABASE_PUBLISHABLE_KEY` (publishable/anon, не secret) |
| Клиент | `src/lib/supabase.js` | `createClient`, `detectSessionInUrl` включён |
| Сессия | `localStorage` библиотеки | `sb-<ref>-auth-token`; приложение её не пишет |
| Выход | `supabase.auth.signOut()` | Удаляет сессию; записи в базе остаются |

Поведение:

- `App` при старте вызывает `getSession()` и подписывается на `onAuthStateChange`; до готовности рендерится `null`;
- вход: `signInWithPassword`; неверная пара → «Неверная почта или пароль», пароль очищается;
- регистрация: `signUp`; при выключенном подтверждении почты сессия создаётся сразу;
- если подтверждение включат, `signUp` вернёт пользователя без сессии → сообщение «Проверьте почту и подтвердите аккаунт»;
- повторная регистрация существующей почты распознаётся по пустому `identities` → «Эта почта уже зарегистрирована. Войдите.»;
- ошибки Supabase переводятся в русские тексты в `src/lib/auth.js`; сетевые ошибки и лимиты писем имеют отдельные сообщения;
- в шапке показывается часть почты до `@`.

### 7.2 RLS

| Таблица | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `entries` | `auth.uid() = user_id` | `with check auth.uid() = user_id` | `using` и `with check auth.uid() = user_id` | `using auth.uid() = user_id` |
| `profiles` | `auth.uid() = id` | нет политики (триггер) | `using` и `with check auth.uid() = id` | нет политики |

`with check` в UPDATE не даёт «переписать» строку на другого пользователя. Права `anon` отозваны; проверено, что анонимный `select` к обеим таблицам возвращает 401.

### 7.3 Восстановление пароля

```
[LoginScreen, «Забыл пароль»]
  resetPasswordForEmail(email, {
    redirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href
  })
        ▼
[письмо Supabase]
  ссылка с токеном → приложение
        ▼
[App при старте]
  isRecoveryRedirect() по #type=recovery → сразу ResetPasswordScreen
  supabase-js разбирает ссылку → событие PASSWORD_RECOVERY
        ▼
[ResetPasswordScreen]
  updateUser({ password })
        ▼
[обычная сессия] → DiaryApp
```

- `isRecoveryRedirect()` проверяет `type=recovery` до первого события, поэтому экран входа не мелькает;
- `PASSWORD_RECOVERY` включает флаг `recovery` в `useAuth`;
- экран нового пароля показывается **до** дневника, даже если сессия восстановления уже есть;
- «Вернуться ко входу» вызывает `signOut()` и сбрасывает `recovery` — выход из тупика при устаревшей ссылке;
- ссылка одноразовая; повторный переход показывает ошибку «Ссылка устарела. Запросите новое письмо…»;
- `BASE_URL` учитывает подпапку: локально ссылка ведёт на `http://127.0.0.1:5173/`, на Pages — на `https://daryaagafonova7.github.io/daylog/`;
- в Supabase должны быть Site URL `https://daryaagafonova7.github.io/daylog/` и Redirect URLs: `https://daryaagafonova7.github.io/daylog/**`, `http://127.0.0.1:5173/**`.

---

## 8. Состояние приложения

| Состояние | Где живёт | Время жизни |
|---|---|---|
| `entries` | `useEntries` | Кэш строк базы на время сессии |
| `loading`, `loadError`, `saveError` | `useEntries` | До завершения загрузки / до следующего успешного запроса |
| `user`, `loading`, `recovery`, `error` | `useAuth` | До выхода или перезагрузки |
| Поля входа и режим карточки | `LoginScreen` | Пока экран смонтирован |
| Поля нового пароля | `ResetPasswordScreen` | Пока экран смонтирован |
| Текущая дата `today` | `DiaryApp` | Обновляется каждые 30 секунд |
| Активная вкладка `tab` | `DiaryApp` | До перезагрузки |
| Черновик формы, `pending` | `EntryForm` | Пока компонент смонтирован |
| Режим правки на «Сегодня» | `TodayTab` | Локально, до успешного сохранения/отмены |
| Режим правки в истории | `HistoryTab` | Локально, по `editingId` |
| Открытые диалоги | `TodayTab`, `HistoryTab` | Локально, до закрытия |

Главное: **источник истины — база**. React-состояние `entries` нужно для отрисовки и обновляется только по ответу сервера; оптимистичных записей нет.

---

## 9. Жизненный цикл данных

### Чтение при входе

1. `useEntries(userId)` ставит `loading = true`.
2. `fetchEntries` запрашивает строки пользователя (`order date desc`).
3. `getProfile` читает `demo_seeded`; при ошибке чтения считается, что демо уже было — лучше не дублировать.
4. Если флаг `false`, вставляются 14 демо-записей с `ignoreDuplicates: true`, затем ставится флаг и список перечитывается.
5. `loading = false`; до этого момента «Пока пусто» и форма не показываются.

### Демо-данные

- Демо вставляются только при `profiles.demo_seeded = false`.
- Конфликт по `(user_id, date)` игнорируется — повторный запуск не дублирует строки.
- «Очистить всё» удаляет строки и повторно ставит флаг, поэтому демо не возвращается.
- Если строка профиля отсутствует (например, триггер не установлен), флаг не обновится; дубли всё равно не появятся, но демо может вернуться после очистки.

### Запись, удаление, очистка

- `saveEntry` — upsert по `(user_id, date)`; ответ сервера заменяет строку в состоянии.
- `deleteEntry` — удаление по `id`; строка убирается из состояния после успеха.
- `clearAll` — удаление всех строк пользователя, затем `demo_seeded = true`.
- При ошибке состояние не меняется, показываются баннер и/или `form-error`.

### Выход

- «Выйти» вызывает `signOut()`; записи в базе не меняются.
- Повторный вход тем же аккаунтом показывает те же строки.
- Сессия живёт в `localStorage` библиотеки; при `F5` восстанавливается без вспышки экрана входа.

---

## 10. Ограничения текущей реализации

### Данные и база

- Все записи пользователя загружаются одним запросом; пагинации нет — для ежедневных записей это приемлемо.
- Демо вставляются при каждом входе, если флаг не установился; уникальный ключ защищает от дублей, но лишний запрос возможен.
- `date` — локальный календарный день, `created_at`/`updated_at` — UTC; сравнение дат идёт по строке `YYYY-MM-DD`.
- Нет офлайна: без сети загрузка и сохранение показывают ошибку, данные не кэшируются.
- Синхронизации между вкладками в реальном времени нет: вкладки видят состояние на момент загрузки, побеждает последняя запись.
- Нет экспорта, импорта и массового восстановления удалённого.

### Аутентификация

- Политика паролей — по умолчанию Supabase (минимум 6 символов); смены почты и соцвходов нет.
- Встроенный SMTP Supabase имеет жёсткие лимиты писем; для надёжной доставки нужен свой SMTP.
- Сессия хранится в `localStorage`; как у любого SPA, XSS может её украсть — защита данных по-прежнему в RLS.
- Подтверждение почты сейчас выключено; включение не требует переделки кода, но потребует SMTP.
- Нет ограничения попыток входа на стороне приложения — действуют лимиты Supabase.

### Интерфейс и состояние

- Состояние правки, диалогов и черновика не сохраняется между перезагрузками.
- Обе вкладки всегда смонтированы; неактивная скрыта, поэтому черновик переживает переключение вкладок.
- Дата обновляется раз в 30 секунд; в фоновой вкладке таймер может замедляться.
- Роутера нет. Есть локальные unit/component-тесты Vitest (`pnpm test`) без настоящего Supabase и ключей; те же тесты и `pnpm build` выполняются в pull request на GitHub. Playwright, smoke, E2E и RLS-проверки — после публикации по [PLAN-tests.md](PLAN-tests.md).
- Публикация — только GitHub Pages из workflow; локальный `pnpm build` использует `base: '/'`, поэтому проверять пути Pages нужно с `DAYLOG_BASE=/daylog/`.
- Бандл вырос из-за `@supabase/supabase-js` (около 630 кБ минифицированного); код-сплиттинга пока нет.

---

## 11. Предложения на будущее

Не часть текущей реализации; требуют отдельного согласования.

- Пагинация или виртуальный список при росте числа записей.
- Код-сплиттинг клиента Supabase и экранов входа, чтобы уменьшить стартовый бандл.
- Свой SMTP и включение подтверждения почты.
- Realtime-подписка на `entries` для синхронизации вкладок.
- Экспорт и импорт JSON.
- Тесты: unit для маппинга `entriesApi`, хуков `useEntries`/`useAuth` и экранов входа; E2E основного сценария на Playwright — после публикации.
- Аудит доступности: контраст акцентного текста, фокус, клавиатурная навигация.
- Error boundary, чтобы ошибка рендера не ломала всё приложение.

---

## 12. Связанные документы

- [PRD.md](PRD.md) — продукт, сценарий, функции, данные.
- [DESIGN.md](DESIGN.md) — визуальный стиль.
- [PLAN-v1.11.md](PLAN-v1.11.md) — план перехода на Supabase и проверки.
- [PLAN-tests.md](PLAN-tests.md) — план и реестр тестов.
- [PLAN-deploy.md](PLAN-deploy.md) — CI и публикация на GitHub Pages.
- [README.md](README.md) — локальный запуск и настройка `.env.local`.
- [PLAN-v1.1.md](PLAN-v1.1.md) … [PLAN-v1.8.md](PLAN-v1.8.md) — предыдущие итерации.
