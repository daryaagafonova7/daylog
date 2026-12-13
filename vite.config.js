import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages publishes the project site under /daylog/.
  // Локально base остаётся '/', чтобы работали dev-сервер, start-app.cmd
  // и локальные Redirect URLs Supabase.
  base: process.env.DAYLOG_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    // Архивы в корне проекта могут быть заняты другим процессом (EBUSY)
    // и роняют file watcher Vite.
    watch: {
      ignored: ['**/*.zip'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
