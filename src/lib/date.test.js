import { describe, expect, it, vi } from 'vitest'
import {
  addDays,
  dateKey,
  formatLongDate,
  formatShortDate,
  parseKey,
  todayKey,
} from './date.js'

describe('dateKey', () => {
  it('сохраняет локальный день в начале и в конце суток', () => {
    expect(dateKey(new Date(2026, 10, 11, 0, 30))).toBe('2026-11-11')
    expect(dateKey(new Date(2026, 10, 11, 23, 59))).toBe('2026-11-11')
  })

  it('дополняет месяц и день нулями', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('parseKey', () => {
  it('возвращает локальную дату с теми же компонентами', () => {
    const date = parseKey('2026-11-11')

    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(10)
    expect(date.getDate()).toBe(11)
  })

  it('переживает обратное преобразование в ключ', () => {
    const keys = [
      '2026-01-01',
      '2026-01-31',
      '2026-02-01',
      '2026-02-28',
      '2026-03-01',
      '2026-03-31',
      '2026-04-30',
      '2026-05-15',
      '2026-06-30',
      '2026-07-01',
      '2026-08-31',
      '2026-09-30',
      '2026-10-01',
      '2026-10-31',
      '2026-11-11',
      '2026-11-30',
      '2026-12-01',
      '2026-12-31',
      '2024-02-29',
      '2025-05-15',
    ]

    for (const key of keys) {
      expect(dateKey(parseKey(key))).toBe(key)
    }
  })
})

describe('addDays', () => {
  it('переходит через границу месяца', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30')
  })

  it('переходит через границу года', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  })

  it('учитывает високосный год', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('переходит через даты сезонного перевода часов', () => {
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
    expect(addDays('2026-11-01', -1)).toBe('2026-10-31')
  })
})

describe('formatLongDate', () => {
  it('выводит русскую дату с днём недели и заглавной буквой', () => {
    expect(formatLongDate('2026-11-11')).toBe('Среда, 11 ноября')
  })
})

describe('formatShortDate', () => {
  it('выводит день и месяц в родительном падеже', () => {
    expect(formatShortDate('2026-11-11')).toBe('11 ноября')
  })
})

describe('todayKey', () => {
  it('совпадает с ключом текущего локального дня', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 10, 11, 12, 0, 0))
      expect(todayKey()).toBe('2026-11-11')
    } finally {
      vi.useRealTimers()
    }
  })
})
