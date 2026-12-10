const ENTRIES_KEY = 'daylog.entries.v1'
const SEEDED_KEY = 'daylog.seeded.v1'
const BACKUP_KEY = 'daylog.entries.v1.backup'

const MOODS = ['good', 'ok', 'hard']

function isValidEntry(entry) {
  if (!entry || typeof entry !== 'object') return false
  if (typeof entry.id !== 'string') return false
  if (typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return false
  if (typeof entry.text !== 'string') return false
  if (entry.mood !== null && entry.mood !== undefined && !MOODS.includes(entry.mood)) return false
  return true
}

function normalizeEntry(entry) {
  return {
    id: entry.id,
    date: entry.date,
    text: entry.text,
    difference: typeof entry.difference === 'string' ? entry.difference : '',
    mood: MOODS.includes(entry.mood) ? entry.mood : null,
    createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date().toISOString(),
    updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
  }
}

function saveBackup(raw) {
  try {
    localStorage.setItem(
      BACKUP_KEY,
      JSON.stringify({ savedAt: new Date().toISOString(), raw }),
    )
    return true
  } catch {
    return false
  }
}

/**
 * Загружает записи и сообщает о проблеме хранилища.
 * `entries === null` — данных ещё не было (первый запуск).
 * `issue`: 'none' | 'corrupt' | 'unavailable'.
 * `backupSaved` актуален только для issue === 'corrupt'.
 */
export function loadEntries() {
  let raw
  try {
    raw = localStorage.getItem(ENTRIES_KEY)
  } catch {
    return { entries: [], issue: 'unavailable', backupSaved: false }
  }

  if (raw === null) {
    return { entries: null, issue: 'none', backupSaved: false }
  }

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { entries: [], issue: 'corrupt', backupSaved: saveBackup(raw) }
  }

  if (!Array.isArray(parsed)) {
    return { entries: [], issue: 'corrupt', backupSaved: saveBackup(raw) }
  }

  return {
    entries: parsed.filter(isValidEntry).map(normalizeEntry),
    issue: 'none',
    backupSaved: false,
  }
}

export function writeEntries(entries) {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries))
    return true
  } catch {
    return false
  }
}

export function hasSeeded() {
  try {
    return localStorage.getItem(SEEDED_KEY) === '1'
  } catch {
    return false
  }
}

export function markSeeded() {
  try {
    localStorage.setItem(SEEDED_KEY, '1')
  } catch {
    /* ignore */
  }
}
