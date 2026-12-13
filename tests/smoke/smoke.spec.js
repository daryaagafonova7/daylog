import { test, expect } from '@playwright/test'

const email = process.env.SMOKE_TEST_EMAIL
const password = process.env.SMOKE_TEST_PASSWORD
const baseURL = process.env.SMOKE_BASE_URL

test.describe.configure({ mode: 'serial' })

test('вход → запись дня → сохранение → перезагрузка → выход', async ({ page }) => {
  test.skip(!baseURL, 'Не задан SMOKE_BASE_URL')
  test.skip(!email || !password, 'Не заданы SMOKE_TEST_EMAIL / SMOKE_TEST_PASSWORD')

  // Маркер с временем прогона: тест повторяемый, а не «проверить один раз».
  const marker = `smoke-${Date.now()}`
  const momentText = `Smoke: момент дня ${marker}`
  const differenceText = `smoke-отличие ${marker}`

  await page.goto(baseURL, { waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel('Почта', { exact: true })).toBeVisible()

  // Вход тестовым аккаунтом.
  await page.getByLabel('Почта', { exact: true }).fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  await expect(
    page.getByRole('tab', { name: 'Сегодня', exact: true }),
  ).toBeVisible({ timeout: 20_000 })

  // Если за сегодня уже есть запись (предыдущий прогон smoke) — форма скрыта,
  // вместо неё карточка с «Редактировать»: открыть правку, чтобы тест был повторяемым.
  const editButton = page.getByRole('button', { name: 'Редактировать', exact: true })
  if (await editButton.isVisible().catch(() => false)) {
    await editButton.click()
  }

  // Форма «Сегодня»: текст + отличие.
  const entryText = page.locator('#entry-text')
  const entryDifference = page.locator('#entry-difference')
  await expect(entryText).toBeVisible({ timeout: 15_000 })

  // Сохранение только после ответа сервера: карточка появляется после upsert.
  await entryText.fill(momentText)
  await entryDifference.fill(differenceText)

  // Стикер настроения «Хорошо».
  const goodSticker = page.locator('.mood-good').first()
  await goodSticker.click()

  // В новой записи кнопка «Сохранить», в правке — «Сохранить изменения».
  await page.getByRole('button', { name: /^Сохранить/ }).first().click()

  // Карточка появилась с введённым текстом.
  await expect(page.getByText(momentText, { exact: false }).first()).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByText(differenceText, { exact: false }).first()).toBeVisible()

  // Перезагрузка страницы: запись осталась (прочитана из Supabase заново).
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(
    page.getByRole('tab', { name: 'Сегодня', exact: true }),
  ).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(momentText, { exact: false }).first()).toBeVisible({
    timeout: 15_000,
  })

  // Выход → экран входа.
  await page.getByRole('button', { name: 'Выйти', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible({
    timeout: 15_000,
  })
})
