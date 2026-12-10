# План миграции v1.2: shadcn/ui

**Дата:** 11 ноября 2026
**Статус:** функциональная часть выполнена в составе [PLAN-v1.3.md](PLAN-v1.3.md); визуальная заменена [DESIGN.md](DESIGN.md)
**База:** [PRD.md](PRD.md), предыдущая итерация: [PLAN-v1.1.md](PLAN-v1.1.md)

**Обновление 11.11.2026:** тема, палитра и шрифт больше не сохраняются как раньше — применяются токены DESIGN.md. Функциональная миграция на shadcn/ui остаётся в силе и входит в v1.3.

Переход на shadcn/ui без изменения сценария, текстов, функций, данных в localStorage и общей компоновки. P2, новые функции и редизайн не входят.

## 1. Проверка доступности (факты)

- Реестр `ui.shadcn.com/r/...` доступен (HTTP 200).
- CLI `shadcn@4.23.0` работает: определяет Vite, Tailwind v4 и alias, пишет `components.json`, генерирует компоненты.
- JavaScript поддерживается: при `"tsx": false` файлы создаются как `.jsx`.
- Проверено на одноразовой копии Vite 7.3.8 + React 19.3.1 + Tailwind 4.3.5: init, генерация 11 компонентов и `vite build` проходят.
- Версии из проверки: `cn@0.5.2`, `radix-ui@1.8.1`, `class-variance-authority@0.7.1`, `lucide-react@1.71.0`, `tw-animate-css@1.4.0`, `shadcn@4.23.0`, `@fontsource-variable/geist@5.3.0`.

Ограничения среды (только для команд миграции):
- CLI вызывает `pnpm` по имени, а его нет в `PATH` — нужен временный `pnpm.cmd`-shim с абсолютными путями к Node и `pnpm.mjs`.
- `pnpm add` внутри CLI требует разрешённого build-скрипта esbuild и полного доступа (в workspace-write — `EPERM`). В проекте `allowBuilds: esbuild` уже настроен.
- Это разовые операции установки/генерации; в рантайме приложения не нужны.

## 2. Согласованные решения

1. **Тема:** сохранить текущую палитру и шрифт; не подключать Geist и стандартную тему Nova как есть.
2. **«Отметка выполнения»:** такого элемента в приложении нет; чекбокс не добавляем. Стикер настроения переводится на `ToggleGroup`.
3. **Подтверждение очистки:** `Dialog` без крестика; Esc и клик по фону закрывают, как сейчас; тексты и кнопки сохраняются.

## 3. Карта замен

| Сейчас | Компонент shadcn | Что сохраняем |
|---|---|---|
| Вкладки «Сегодня/История» | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` | Две вкладки, порядок, черновик и правка не теряются (`forceMount`) |
| «Что запомнилось» | `Textarea` + `Label` | Текст, лимит 600, плейсхолдер, валидация |
| «Чем отличался» | `Input` + `Label` | Лимит 140, необязательность |
| Кнопки «Сохранить», «Редактировать», «Отмена», «Записать сегодня» | `Button` (`default`, `outline`, `ghost`, `lg`, `sm`) | Все тексты и обработчики |
| Три стикера настроения | `ToggleGroup` + `ToggleGroupItem` | Символы ✦/✧/✶, подписи, цвета, необязательность, снятие выбора |
| Карточка дня | `Card`, `CardHeader`, `CardContent`, `CardFooter` | Дата, текст, «Чем отличался», кнопка правки, порядок |
| Стикер в карточке | `Badge` с кастомными цветами | Символ и подпись |
| Меню ⋯ | `DropdownMenu` + `DropdownMenuItem variant="destructive"` | Один пункт «Очистить всё», закрытие по Esc/вне |
| Диалог подтверждения | `Dialog` (`showCloseButton={false}`) | Заголовок, текст с количеством, «Отмена»/«Очистить» |
| Баннер хранилища | `Alert` + `AlertDescription` | Тексты, `role="status"` через prop |
| Пустая история | `Card`-контейнер + `Button` | «Пока пусто», подсказка, CTA |

Не заменяем: заголовки, тексты, пустое состояние как композицию, стикерный визуальный приём (остаются кастомные классы), декоративные разделители.

## 4. Зависимости

**Runtime:**

| Пакет | Версия | Зачем |
|---|---|---|
| `cn` | `^0.5.2` | `cn()` вместо clsx + tailwind-merge |
| `radix-ui` | `^1.8.1` | Tabs/Dialog/DropdownMenu/ToggleGroup |
| `class-variance-authority` | `^0.7.1` | Варианты Button/Badge/Alert |
| `lucide-react` | `^1.71.0` | Иконки |
| `tw-animate-css` | `^1.4.0` | Анимации shadcn |
| `shadcn` | `^4.23.0` | `@import "shadcn/tailwind.css"` |

**Dev:**

| Пакет | Версия |
|---|---|
| `tailwindcss` | `^4.3.5` |
| `@tailwindcss/vite` | `^4.3.5` |

Не ставим: `@fontsource-variable/geist` (сохраняем текущий шрифт), TypeScript, UI-киты помимо shadcn, state-менеджеры.

Существующие `react@19.3.1`, `react-dom@19.3.1`, `vite@7.3.8`, `@vitejs/plugin-react@5.2.0` сохраняются.

## 5. Конфигурация и команды

1. `jsconfig.json`:
   ```json
   { "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./src/*"] } } }
   ```
2. `vite.config.js`: alias `@` через `path.resolve(import.meta.dirname, './src')`, плагин `tailwindcss()`.
3. `src/styles.css`: `@import "tailwindcss";`, `@import "tw-animate-css";`, `@import "shadcn/tailwind.css";`.
4. Временный shim: `%TEMP%\shadcn-bin\pnpm.cmd` с абсолютными путями к Node и `pnpm.mjs`; добавить каталог в `PATH` только на время команд.
5. Инициализация:
   ```
   pnpm dlx shadcn@latest init -t vite -b radix -p nova -y --css-variables
   ```
   Ожидаемый результат: `components.json` (`style: "radix-nova"`, `tsx: false`, `css: "src/styles.css"`), `src/lib/utils.js`, зависимости в `package.json`.
6. Компоненты:
   ```
   pnpm dlx shadcn@latest add button input textarea label tabs dialog dropdown-menu card alert badge toggle-group
   ```
   `toggle` создаётся автоматически как зависимость `toggle-group`.

Перед init сохранить копию `src/styles.css`: CLI вставляет свои импорты и тему и перезаписывает файл.

## 6. Стили и тема

- Оставить импорты Tailwind/shadcn, `@custom-variant dark`.
- Токены привязать к текущей палитре:
  - `--background: var(--page)`, `--foreground: var(--text)`;
  - `--card: var(--surface)`, `--popover: var(--surface)`;
  - `--primary: var(--accent)`, `--primary-foreground: #fffdfa`;
  - `--secondary: #eae3d8`, `--muted: #efe9e0`, `--muted-foreground: var(--muted)`;
  - `--border: var(--line)`, `--input: var(--line)`, `--ring: var(--accent)`;
  - `--destructive: var(--danger)`, `--radius: 0.75rem`.
- `--font-sans` — текущий системный стек; `--font-heading` = `--font-sans`; импорт Geist удалить.
- Размеры под текущую компоновку задавать классами:
  - `Input` — `h-11 rounded-xl px-3.5`;
  - `Textarea` — `min-h-[132px] rounded-xl`;
  - primary-кнопки — `h-11 px-5 rounded-xl`, мелкие — `h-8`, иконка ⋯ — `size-10`;
  - карточки — `rounded-2xl border` без ring;
  - вкладки — контейнер `h-auto w-full rounded-full`, триггеры `flex-1 rounded-full`.
- Удалить стили заменённых элементов: `.tabs/.tab`, `.button*`, `.field__input*`, `.entry-card*`, `.dialog`, `.overlay`, `.history-menu*`, `.storage-notice`, `.panel`.
- Сохранить/адаптировать: оболочка `.app`, `.app-header`, `.today-date`, `.today-hint`, `.empty-state`, `.form-actions`, `.form-error`, стикеры `.mood-*` (селектор выбранного состояния — `[data-state="on"]`).
- Анимация панели: `[data-slot="tabs-content"][data-state="active"] { animation: panel-in 0.18s ease; }`.

## 7. Изменения по файлам

| Файл | Изменения |
|---|---|
| `jsconfig.json` | новый, alias `@/*` |
| `vite.config.js` | Tailwind-плагин, alias |
| `components.json` | создаёт CLI |
| `package.json` | зависимости из раздела 4 |
| `src/lib/utils.js` | создаёт CLI (`export { cn } from "cn"`) |
| `src/components/ui/*.jsx` | сгенерированные компоненты (11 файлов) |
| `src/App.jsx` | `Tabs` вместо `nav`, `TabsContent forceMount`, без ручных `role=tabpanel` |
| `src/components/EntryForm.jsx` | `Label`, `Input`, `Textarea`, `Button` |
| `src/components/MoodPicker.jsx` | `ToggleGroup`, стикерные классы, `null`/снятие выбора |
| `src/components/EntryCard.jsx` | `Card`, `Badge`, `Button` |
| `src/components/HistoryTab.jsx` | `DropdownMenu`, `Dialog`, `Button` для CTA |
| `src/components/ConfirmDialog.jsx` | тот же API, внутри `Dialog` без крестика |
| `src/components/StorageNotice.jsx` | `Alert` с `role="status"` |
| `src/styles.css` | токены, импорты, удаление заменённых стилей |
| `PRD.md` | ссылка на план и статус |
| `PLAN-v1.2.md` | этот файл |

## 8. Что сохраняем

- Сценарий: «Сегодня» → запись → «История» → правка → очистка.
- Тексты: кнопки, подсказки, пустое состояние, диалог, меню, баннеры.
- Функции: одна запись в день, лимиты, валидация, необязательные отличие/стикер, демо 14 дней, очистка.
- Данные: ключи `daylog.entries.v1`, `daylog.seeded.v1`, `daylog.entries.v1.backup`, модель записи и `mood` без изменений.
- Компоновка: порядок блоков и экранов, шапка, вкладки, форма, лента, диалог.
- Поведение: Esc и клик по фону в диалоге, меню только при наличии записей, сохранение черновика между вкладками.

## 9. Краевые случаи и риски

- **Preflight Tailwind** может сдвинуть отступы/заголовки — проверяем визуально, правим только конфликтующие правила.
- **Tabs + forceMount:** неактивная панель остаётся смонтированной и скрытой; черновик сохраняется.
- **ToggleGroup:** повторный клик должен снимать выбор и возвращать `null`; при необходимости — ручная обработка.
- **Dialog:** фокус, Esc, клик по фону; крестик отключён; тексты и кнопки прежние.
- **DropdownMenu:** портал, z-index, закрытие по Esc/вне, пункт «Очистить всё».
- **Вес:** CSS ~6,7 → ~50 КБ, JS увеличится за счёт Radix — ожидаемо.
- **Совместимость данных:** существующие записи в localStorage должны открыться без миграции.
- **CLI/установка:** нужен shim `pnpm` и полный доступ; при сбое `pnpm add` — повторить после ручной установки зависимостей.

## 10. Проверка результата

1. `vite build` проходит.
2. CDP-регрессия: 14 демо, вкладки, черновик и правка между вкладками, сохранение/F5, одна запись в день, меню ⋯, диалог с количеством, очистка, CTA пустой истории, баннеры повреждённого/недоступного хранилища.
3. Клавиатура: стрелки вкладок, Esc/клик по фону диалога, Esc меню, фокус в диалоге.
4. Визуальная проверка 390 и 1024 px: компоновка не изменилась, горизонтального скролла нет, ширина 320 px.
5. Существующие записи из localStorage до миграции отображаются; ключи не изменились.
6. В диалоге нет крестика; кнопки «Отмена»/«Очистить» на месте.

## 11. Вне рамок

- Новые функции (чекбокс «выполнено», поиск, напоминания).
- P2 (синхронизация между вкладками, полировка фокуса вне компонентов).
- Редизайн, смена палитры/шрифта, перестановка блоков.
- TypeScript, тесты в репозитории.

## 12. Порядок выполнения

1. Подготовить `jsconfig.json`, alias и Tailwind-плагин.
2. Сделать копию `styles.css`.
3. Поднять shim и выполнить `init`.
4. Добавить компоненты.
5. Нормализовать `package.json` (dev/runtime, убрать Geist).
6. Свести тему и удалить заменённые стили.
7. Перевести компоненты приложения по таблице раздела 7.
8. Прогнать сборку и CDP-регрессию.
9. Обновить PRD и статус этого плана.
