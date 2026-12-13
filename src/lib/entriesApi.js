import { supabase } from './supabase.js'

const COLUMNS = 'id, date, text, difference, mood, created_at, updated_at'

const LOAD_ERROR = 'Не удалось загрузить записи. Проверьте подключение и обновите страницу.'
const SAVE_ERROR = 'Не удалось сохранить изменения. Проверьте подключение и попробуйте ещё раз.'
const NETWORK_ERROR = 'Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.'

function isNetworkError(error) {
  return /failed to fetch|network|load failed|fetch failed/i.test(error?.message ?? '')
}

function mapSaveError(error) {
  if (isNetworkError(error)) return NETWORK_ERROR
  return SAVE_ERROR
}

/** Строка Postgres → запись приложения (snake_case → camelCase). */
export function toEntry(row) {
  return {
    id: row.id,
    date: row.date,
    text: row.text,
    difference: row.difference ?? '',
    mood: row.mood ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/** Все записи пользователя. RLS и так отдаёт только свои строки. */
export async function fetchEntries(userId) {
  if (!supabase) return { entries: [], error: LOAD_ERROR }

  const { data, error } = await supabase
    .from('entries')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('date', { ascending: false })

  if (error) return { entries: [], error: LOAD_ERROR }
  return { entries: (data ?? []).map(toEntry), error: null }
}

/** Одна запись на дату: уникальный ключ (user_id, date) в базе. */
export async function saveEntry(userId, { date, text, difference, mood }) {
  if (!supabase) return { entry: null, error: SAVE_ERROR }

  const { data, error } = await supabase
    .from('entries')
    .upsert(
      {
        user_id: userId,
        date,
        text,
        difference: difference ?? '',
        mood: mood ?? null,
      },
      { onConflict: 'user_id,date' },
    )
    .select(COLUMNS)
    .single()

  if (error) return { entry: null, error: mapSaveError(error) }
  return { entry: toEntry(data), error: null }
}

export async function deleteEntry(id) {
  if (!supabase) return { error: SAVE_ERROR }

  const { error } = await supabase.from('entries').delete().eq('id', id)
  if (error) return { error: mapSaveError(error) }
  return { error: null }
}

export async function deleteAllEntries(userId) {
  if (!supabase) return { error: SAVE_ERROR }

  const { error } = await supabase.from('entries').delete().eq('user_id', userId)
  if (error) return { error: mapSaveError(error) }
  return { error: null }
}

/** Массовая вставка демо; существующие даты не перезаписываются. */
export async function seedDemoEntries(userId, demoEntries) {
  if (!supabase) return { error: SAVE_ERROR }

  const rows = demoEntries.map((entry) => ({
    user_id: userId,
    date: entry.date,
    text: entry.text,
    difference: entry.difference ?? '',
    mood: entry.mood ?? null,
  }))

  const { error } = await supabase
    .from('entries')
    .upsert(rows, { onConflict: 'user_id,date', ignoreDuplicates: true })

  if (error) return { error: mapSaveError(error) }
  return { error: null }
}
