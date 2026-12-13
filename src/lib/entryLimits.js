/** Лимиты полей записи и нормализация значений перед сохранением. */

export const MAX_TEXT = 600
export const MAX_DIFFERENCE = 140

/** Обрезает пробелы по краям; нестроковые значения превращаются в пустую строку. */
export function normalizeEntryText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function normalizeDifference(value) {
  return typeof value === 'string' ? value.trim() : ''
}

/** Пустой или пробельный текст сохранять нельзя. */
export function isEntryTextValid(value) {
  return normalizeEntryText(value).length > 0
}
