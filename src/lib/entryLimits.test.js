import { describe, expect, it } from 'vitest'
import {
  MAX_DIFFERENCE,
  MAX_TEXT,
  isEntryTextValid,
  normalizeDifference,
  normalizeEntryText,
} from './entryLimits.js'

describe('лимиты полей', () => {
  it('задаёт лимиты 600 и 140 символов', () => {
    expect(MAX_TEXT).toBe(600)
    expect(MAX_DIFFERENCE).toBe(140)
  })
})

describe('normalizeEntryText', () => {
  it('обрезает пробелы по краям, сохраняя внутренние и переводы строк', () => {
    expect(normalizeEntryText('  Привет  ')).toBe('Привет')
    expect(normalizeEntryText('первая строка\nвторая строка')).toBe(
      'первая строка\nвторая строка',
    )
    expect(normalizeEntryText('  два  слова  ')).toBe('два  слова')
  })

  it('превращает нестроковые значения в пустую строку', () => {
    expect(normalizeEntryText(null)).toBe('')
    expect(normalizeEntryText(undefined)).toBe('')
    expect(normalizeEntryText(42)).toBe('')
  })
})

describe('isEntryTextValid', () => {
  it('считает пустой и пробельный текст невалидным', () => {
    expect(isEntryTextValid('')).toBe(false)
    expect(isEntryTextValid('   ')).toBe(false)
    expect(isEntryTextValid('\n\t')).toBe(false)
    expect(isEntryTextValid(null)).toBe(false)
  })

  it('принимает один непробельный символ', () => {
    expect(isEntryTextValid('а')).toBe(true)
    expect(isEntryTextValid('  а  ')).toBe(true)
  })
})

describe('normalizeDifference', () => {
  it('обрезает пробелы и безопасно обрабатывает пустые значения', () => {
    expect(normalizeDifference('  было  ')).toBe('было')
    expect(normalizeDifference('')).toBe('')
    expect(normalizeDifference(undefined)).toBe('')
  })
})
