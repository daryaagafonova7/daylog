import { createClient } from '@supabase/supabase-js'

// URL и публичный ключ (publishable) по своей природе видны в браузере:
// доступ к данным защищает RLS в базе, а не секретность ключа.
// Ключ service_role / secret здесь не используется никогда — он обходит RLS.
function normalizeProjectUrl(value) {
  // Панель Supabase показывает адрес API с /rest/v1/ — библиотеке нужен только домен проекта.
  return (value ?? '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '')
}

function isValidProjectUrl(value) {
  if (!/^https?:\/\/[^\s/]+$/i.test(value)) return false
  try {
    const url = new URL(value)
    return url.pathname === '/' || url.pathname === ''
  } catch {
    return false
  }
}

const supabaseUrl = normalizeProjectUrl(import.meta.env.VITE_SUPABASE_URL)
const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()

/** Настроены ли переменные окружения и создан ли клиент. */
export const isSupabaseConfigured = isValidProjectUrl(supabaseUrl) && Boolean(supabaseKey)

/** Понятный текст ошибки для интерфейса, если переменных нет; иначе null. */
export const supabaseConfigError = isSupabaseConfigured
  ? null
  : 'Supabase не настроен: проверьте VITE_SUPABASE_URL (адрес вида https://<ref>.supabase.co, без /rest/v1) и VITE_SUPABASE_PUBLISHABLE_KEY в .env.local, затем перезапустите dev-сервер.'

// detectSessionInUrl оставлен включённым (по умолчанию): без него ссылка
// из письма о сбросе пароля не создаст сессию восстановления.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
