# PLAN-deploy — CI и публикация на GitHub Pages

**Версия:** 1.0
**Дата:** 13 декабря 2026
**Статус:** реализовано; настройки GitHub и Supabase — за пользователем
**Связанные документы:** [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [PLAN-tests.md](PLAN-tests.md), [README.md](README.md)

## Цель

Проверять тесты и сборку в pull request, а при push в `main` публиковать приложение на GitHub Pages по адресу https://daryaagafonova7.github.io/daylog/ только после успешных проверок.

## Решения

- Один workflow `.github/workflows/ci-cd.yml`: `test` → `build` → `deploy`; `deploy` только для push в `main` и только через `needs: [test, build]`.
- Папка сборки — `dist/`.
- `base` задаётся через `DAYLOG_BASE`: локально `/`, в CI `/daylog/`.
- `VITE_SUPABASE_URL` и `VITE_SUPABASE_PUBLISHABLE_KEY` передаются из repository **Variables** GitHub Actions. Используется только publishable/anon-ключ; `service_role` не используется.
- Ссылка сброса пароля строится от `import.meta.env.BASE_URL`, поэтому локально ведёт на `http://127.0.0.1:5173/`, а на Pages — на `https://daryaagafonova7.github.io/daylog/`.
- Защита ветки `main` не включается: push и merge выполняет пользователь вручную.

## Изменения

- `.github/workflows/ci-cd.yml` — тесты, сборка, публикация.
- `vite.config.js` — `base` из `DAYLOG_BASE`.
- `src/lib/auth.js` — `redirectTo` с учётом `BASE_URL`.
- `README.md` — запуск, `.env.local`, тесты, сборка, публикация.
- `PRD.md`, `ARCHITECTURE.md`, `PLAN-tests.md` — CI и Pages больше не исключены.

## Проверки

- `pnpm test` — 46 тестов, без ключей и сети.
- `pnpm build` с `DAYLOG_BASE=/daylog/` — в `dist/index.html` пути `/daylog/assets/...`.
- `pnpm preview` — приложение открывается по `/daylog/`.
- В PR — зелёные `Тесты (Vitest)` и `Сборка`; в `main` — дополнительно `Публикация`.

## Ручные настройки

1. GitHub → Settings → Pages → Source: **GitHub Actions**.
2. GitHub → Settings → Secrets and variables → Actions → Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Supabase → Authentication → URL Configuration: Site URL `https://daryaagafonova7.github.io/daylog/`; Redirect URLs `https://daryaagafonova7.github.io/daylog/**`, `http://127.0.0.1:5173/**`.
4. Push в `main` → Actions → `Публикация` → сайт.
