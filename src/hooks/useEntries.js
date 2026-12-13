import { useCallback, useEffect, useState } from 'react'
import { buildDemoEntries } from '../lib/demoData.js'
import {
  deleteAllEntries,
  deleteEntry as deleteEntryRequest,
  fetchEntries,
  saveEntry,
  seedDemoEntries,
} from '../lib/entriesApi.js'
import { getProfile, markDemoSeeded } from '../lib/profilesApi.js'

export function useEntries(userId) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [saveError, setSaveError] = useState(null)

  // Источник истины — база. При входе читаем записи и, если нужно, подсеваем демо.
  useEffect(() => {
    if (!userId) return undefined

    let active = true

    async function load() {
      setLoading(true)
      setLoadError(null)

      const loaded = await fetchEntries(userId)
      if (!active) return

      if (loaded.error) {
        setLoadError(loaded.error)
        setLoading(false)
        return
      }

      let nextEntries = loaded.entries

      const profile = await getProfile(userId)
      if (!active) return

      if (!profile.error && !profile.demoSeeded) {
        const seeded = await seedDemoEntries(userId, buildDemoEntries())
        if (!active) return

        if (seeded.error) {
          setSaveError(seeded.error)
        } else {
          await markDemoSeeded(userId)
          if (!active) return

          const reloaded = await fetchEntries(userId)
          if (active && !reloaded.error) nextEntries = reloaded.entries
        }
      }

      if (!active) return
      setEntries(nextEntries)
      setLoading(false)
    }

    load()

    return () => {
      active = false
    }
  }, [userId])

  // Успех — только после ответа сервера: состояние меняем по возвращённой строке.
  const upsertEntry = useCallback(
    async ({ date, text, difference, mood }) => {
      if (!userId) return false

      const saved = await saveEntry(userId, { date, text, difference, mood })
      if (saved.error) {
        setSaveError(saved.error)
        return false
      }

      setSaveError(null)
      setEntries((previous) => {
        const index = previous.findIndex((entry) => entry.date === date)
        if (index === -1) return [...previous, saved.entry]

        const next = [...previous]
        next[index] = saved.entry
        return next
      })
      return true
    },
    [userId],
  )

  const deleteEntry = useCallback(async (id) => {
    const result = await deleteEntryRequest(id)
    if (result.error) {
      setSaveError(result.error)
      return false
    }

    setSaveError(null)
    setEntries((previous) => previous.filter((entry) => entry.id !== id))
    return true
  }, [])

  const clearAll = useCallback(async () => {
    if (!userId) return false

    const result = await deleteAllEntries(userId)
    if (result.error) {
      setSaveError(result.error)
      return false
    }

    // Флаг защищает от повторного появления демо после очистки.
    await markDemoSeeded(userId)
    setSaveError(null)
    setEntries([])
    return true
  }, [userId])

  return {
    entries,
    loading,
    loadError,
    saveError,
    upsertEntry,
    deleteEntry,
    clearAll,
  }
}
