# Дневник воспоминаний (Daylog)

Личный дневник одного момента дня: короткая запись, чем день отличался, и необязательный стикер настроения. Вход и записи — через Supabase (Auth, Postgres, RLS).

**Стек:** React 19, Vite 7, JavaScript, shadcn/ui (Radix UI, Tailwind CSS 4), Supabase, Vitest.

## Требования

- Node.js 24 (для jsdom нужен Node 22.22+, 24.15+ или новее);
- pnpm 11 (в CI используется 11.28.5).

## Установка

```bash
pnpm install
```

## Настройка `.env.local`

1. Скопируйте пустой шаблон:

   ```bash
   cp .env.example .env.local
   ```

   Windows (cmd/PowerShell):

   ```bat
   copy .env.example .env.local
   ```

2. Заполните две переменные:

   ```dotenv
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
   ```

   Значения — в Supabase Dashboard → **Project Settings → API**:
   - `VITE_SUPABASE_URL` — Project URL. Без `/rest/v1` и без слэша на конце;
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — publishable key (`sb_publishable_...`) или legacy `anon` key.

3. После изменения `.env.local` перезапустите dev-сервер.

Важно:

- `.env.local` не попадает в git (`.env` и `*.local` есть в `.gitignore`);
- в клиенте используется только публичный publishable/anon-ключ; защита данных — RLS;
- `service_role` или `secret` key добавлять нельзя: он обходит RLS и попадёт в публичный бандл;
- значения не нужно коммитить или присылать в чат.

## Запуск

```bash
pnpm dev
```

Приложение: http://127.0.0.1:5173/

На Windows можно запустить `start-app.cmd` — он откроет браузер и dev-сервер.

Локально `base` равен `/`, поэтому адрес остаётся корнем сайта.

## Тесты

```bash
pnpm test        # один прогон
pnpm test:watch  # режим наблюдения
```

Тесты не обращаются к настоящему Supabase, не требуют ключей, сети и `.env.local`.

## Smoke-тест (Playwright, против опубликованного сайта)

Отдельно от `pnpm test` — один e2e-тест в `tests/smoke/smoke.spec.js`: открывает сайт, входит тестовым аккаунтом, заполняет запись «Сегодня», выбирает стикер, сохраняет, обновляет страницу и убеждается, что запись осталась, затем выходит. Данные входа берутся только из окружения и не записываются в код/логи.

Локально (сначала установите Chromium: `pnpm exec playwright install chromium`):

```bash
SMOKE_BASE_URL=https://daryaagafonova7.github.io/daylog/ \
SMOKE_TEST_EMAIL=… \
SMOKE_TEST_PASSWORD=… \
pnpm test:smoke
```

Windows (PowerShell):

```powershell
$env:SMOKE_BASE_URL = 'https://daryaagafonova7.github.io/daylog/'
$env:SMOKE_TEST_EMAIL = '…'
$env:SMOKE_TEST_PASSWORD = '…'
pnpm test:smoke
```

Без заданных переменных тест просто пропускается. В CI job `Smoke (Playwright)` идёт после публикации, с `SMOKE_BASE_URL` из deploy и секретами `SMOKE_TEST_EMAIL` / `SMOKE_TEST_PASSWORD` только на шаге запуска теста.

## Сборка

```bash
pnpm build
pnpm preview
```

`pnpm build` создаёт `dist/`. Локальная сборка использует `base: '/'`.

Для проверки сборки под GitHub Pages:

```bash
DAYLOG_BASE=/daylog/ pnpm build
DAYLOG_BASE=/daylog/ pnpm preview
```

В PowerShell:

```powershell
$env:DAYLOG_BASE = '/daylog/'
pnpm build
pnpm preview
```

`DAYLOG_BASE` нужен и сборке, и `preview`: иначе сервер отдаст `dist/` из корня, а ссылки в `index.html` будут вести на `/daylog/assets/...`.

Предпросмотр откроется по адресу `http://localhost:4173/daylog/`.

## Публикация на GitHub Pages

Сайт: **https://daryaagafonova7.github.io/daylog/**

Схема:

1. pull request в `main` → GitHub Actions запускает `Тесты (Vitest)`, затем `Сборка`;
2. push/merge в `main` → после успешных тестов и сборки job `Публикация` выкладывает `dist/` на GitHub Pages;
3. если тесты или сборка упали, публикация не запускается.

Настройки репозитория, которые нужны один раз:

- **Settings → Pages → Build and deployment → Source:** `GitHub Actions`;
- **Settings → Secrets and variables → Actions → Variables:** добавить
  - `VITE_SUPABASE_URL`;
  - `VITE_SUPABASE_PUBLISHABLE_KEY`.

  Это repository Variables, а не Secrets: publishable-ключ всё равно встраивается в публичный JS, секретом он не является. Значения те же, что в `.env.local`.

В CI сборка получает `DAYLOG_BASE=/daylog/`, поэтому ресурсы собираются как `/daylog/assets/...`. Если папка или URL проекта изменятся, обновите `base` в `vite.config.js` и `DAYLOG_BASE` в workflow.

### Восстановление пароля на опубликованном сайте

В Supabase → **Authentication → URL Configuration**:

- Site URL: `https://daryaagafonova7.github.io/daylog/`;
- Redirect URLs: `https://daryaagafonova7.github.io/daylog/**` и `http://127.0.0.1:5173/**`.

Код берёт адрес возврата из `import.meta.env.BASE_URL`: локально это `http://127.0.0.1:5173/`, на Pages — `https://daryaagafonova7.github.io/daylog/`.

## Где смотреть результат

| Что | Где |
|---|---|
| Тесты локально | вывод `pnpm test`: `Tests 46 passed` |
| Проверки в PR | вкладка **Checks** в pull request или `Actions` |
| Сборка | job `Сборка`, артефакт `github-pages` в запуске Actions |
| Публикация | job `Публикация`, environment `github-pages` |
| Сайт | https://daryaagafonova7.github.io/daylog/ |
| Настройки Pages | `Settings → Pages` |

После деплоя при необходимости обновите страницу с `Ctrl+F5`: `index.html` может закэшироваться, а имена JS/CSS-файлов меняются при каждой сборке.

## Частые проблемы

- **Белая страница или 404 на `/assets/...`** — неверный `base`. Для Pages сборка должна содержать `/daylog/assets/...`.
- **«Supabase не настроен»** — не заданы `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` при сборке или в `.env.local`; после изменения перезапустите dev-сервер.
- **Ссылка сброса пароля ведёт не туда** — проверьте Site URL и Redirect URLs в Supabase.
- **Публикация не запустилась** — job `deploy` выполняется только для push в `main` после успешных `test` и `build`.
