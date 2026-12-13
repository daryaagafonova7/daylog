import { supabase } from './supabase.js'

const PROFILE_ERROR = 'Не удалось прочитать настройки профиля.'

/**
 * `demoSeeded` — демо этому пользователю уже подсевалось.
 * При ошибке чтения считаем, что подсевалось: лучше не дублировать демо.
 */
export async function getProfile(userId) {
  if (!supabase) return { demoSeeded: true, error: PROFILE_ERROR }

  const { data, error } = await supabase
    .from('profiles')
    .select('demo_seeded')
    .eq('id', userId)
    .maybeSingle()

  if (error) return { demoSeeded: true, error: PROFILE_ERROR }
  return { demoSeeded: Boolean(data?.demo_seeded), error: null }
}

/** Ставит флаг после успешной вставки демо (и при «Очистить всё»). */
export async function markDemoSeeded(userId) {
  if (!supabase) return { error: PROFILE_ERROR }

  const { error } = await supabase.from('profiles').update({ demo_seeded: true }).eq('id', userId)
  if (error) return { error: PROFILE_ERROR }
  return { error: null }
}
