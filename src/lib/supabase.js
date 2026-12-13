import { createClient } from '@supabase/supabase-js'

// URL и публичный ключ (publishable) по своей природе видны в браузере:
// доступ к данным защищает RLS в базе, а не секретность ключа.
// Ключ service_role / secret здесь не используется никогда — он обходит RLS.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Настроены ли переменные окружения и создан ли клиент. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

/** Понятный текст ошибки для интерфейса, если переменных нет; иначе null. */
export const supabaseConfigError = isSupabaseConfigured
  ? null
  : 'Supabase не настроен: добавьте VITE_SUPABASE_URL и VITE_SUPABASE_PUBLISHABLE_KEY в .env.local и перезапустите dev-сервер.'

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
