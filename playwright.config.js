import { defineConfig, devices } from '@playwright/test'

// Smoke проходит против уже опубликованного сайта (SMOKE_BASE_URL)
// или локального dev/preview. Данные входа — только из окружения:
// в репозиторий, тест и логи они не попадают.
export default defineConfig({
  testDir: './tests/smoke',
  timeout: 60_000,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: process.env.SMOKE_BASE_URL || 'http://127.0.0.1:5173',
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
