import { useCallback, useEffect, useState } from 'react'
import { buildDemoEntries } from '../lib/demoData.js'
import { hasSeeded, loadEntries, markSeeded, writeEntries } from '../lib/storage.js'

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function loadInitialState() {
  const loaded = loadEntries()

  // Хранилище не прочиталось: работаем в памяти, демо не подсеваем.
  if (loaded.issue === 'unavailable') {
    return {
      entries: [],
      loadIssue: loaded.issue,
      backupSaved: false,
      writeFailed: false,
    }
  }

  // Данные были, но повреждены: они уже сохранены в резервную копию.
  if (loaded.issue === 'corrupt') {
    return {
      entries: [],
      loadIssue: loaded.issue,
      backupSaved: loaded.backupSaved,
      writeFailed: false,
    }
  }

  // Данных ещё не было — обычный первый запуск.
  if (loaded.entries === null) {
    if (hasSeeded()) {
      const saved = writeEntries([])
      return { entries: [], loadIssue: null, backupSaved: false, writeFailed: !saved }
    }

    const demo = buildDemoEntries()
    const saved = writeEntries(demo)
    if (saved) markSeeded()
    return { entries: demo, loadIssue: null, backupSaved: false, writeFailed: !saved }
  }

  return {
    entries: loaded.entries,
    loadIssue: null,
    backupSaved: false,
    writeFailed: false,
  }
}

export function useEntries() {
  const [initial] = useState(loadInitialState)
  const [entries, setEntries] = useState(initial.entries)
  const [writeFailed, setWriteFailed] = useState(initial.writeFailed)

  useEffect(() => {
    setWriteFailed(!writeEntries(entries))
  }, [entries])

  const upsertEntry = useCallback(({ date, text, difference, mood }) => {
    setEntries((previous) => {
      const now = new Date().toISOString()
      const cleanText = text.trim()
      const cleanDifference = (difference ?? '').trim()
      const cleanMood = mood ?? null
      const index = previous.findIndex((entry) => entry.date === date)

      if (index === -1) {
        return [
          ...previous,
          {
            id: createId(),
            date,
            text: cleanText,
            difference: cleanDifference,
            mood: cleanMood,
            createdAt: now,
            updatedAt: now,
          },
        ]
      }

      const next = [...previous]
      next[index] = {
        ...next[index],
        text: cleanText,
        difference: cleanDifference,
        mood: cleanMood,
        updatedAt: now,
      }
      return next
    })
  }, [])

  const clearAll = useCallback(() => {
    markSeeded()
    setEntries([])
  }, [])

  const deleteEntry = useCallback((id) => {
    setEntries((previous) => previous.filter((entry) => entry.id !== id))
  }, [])

  const storageNotice =
    initial.loadIssue === 'unavailable' || writeFailed
      ? 'unavailable'
      : initial.loadIssue === 'corrupt'
        ? 'corrupt'
        : null

  return {
    entries,
    upsertEntry,
    deleteEntry,
    clearAll,
    storageNotice,
    backupSaved: initial.backupSaved,
  }
}
