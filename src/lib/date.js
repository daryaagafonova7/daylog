const longDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const shortDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
})

/** Локальная дата в формате YYYY-MM-DD (без UTC-сдвигов). */
export function dateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayKey() {
  return dateKey(new Date())
}

export function parseKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key, delta) {
  const date = parseKey(key)
  date.setDate(date.getDate() + delta)
  return dateKey(date)
}

/** «Пятница, 11 ноября» */
export function formatLongDate(key) {
  const text = longDateFormatter.format(parseKey(key))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** «11 ноября» */
export function formatShortDate(key) {
  return shortDateFormatter.format(parseKey(key))
}
