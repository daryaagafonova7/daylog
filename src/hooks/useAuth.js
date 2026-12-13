import { useCallback, useEffect, useState } from 'react'
import {
  getSession,
  isRecoveryRedirect,
  onAuthChange,
  requestPasswordReset,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from '../lib/auth.js'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Ссылка из письма о сбросе: экран «Новый пароль» показывается до дневника.
  const [recovery, setRecovery] = useState(isRecoveryRedirect)

  useEffect(() => {
    let active = true

    getSession().then((session) => {
      if (!active) return
      setUser(session?.user ?? null)
      setLoading(false)
    })

    const unsubscribe = onAuthChange((event, session) => {
      if (!active) return

      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true)
      }

      if (event === 'SIGNED_OUT') {
        setRecovery(false)
        setUser(null)
        return
      }

      if (session?.user) {
        setUser(session.user)
        setLoading(false)
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const result = await signIn(email, password)
    if (result.error) {
      setError(result.error)
      return { ok: false }
    }

    setError('')
    setUser(result.user)
    return { ok: true }
  }, [])

  const register = useCallback(async (email, password) => {
    const result = await signUp(email, password)
    if (result.error) {
      setError(result.error)
      return { ok: false }
    }

    setError('')

    if (result.alreadyRegistered) {
      return { ok: false, alreadyRegistered: true }
    }

    if (result.needsConfirmation) {
      return { ok: true, needsConfirmation: true }
    }

    setUser(result.user)
    return { ok: true }
  }, [])

  // Выход не ждёт сеть: сессию в хранилище библиотека очищает сама.
  const logout = useCallback(() => {
    setError('')
    setUser(null)
    signOut()
  }, [])

  const requestReset = useCallback(async (email) => {
    const result = await requestPasswordReset(email)
    if (result.error) {
      setError(result.error)
      return { ok: false }
    }

    setError('')
    return { ok: true }
  }, [])

  const setNewPassword = useCallback(async (password) => {
    const result = await updatePassword(password)
    if (result.error) {
      setError(result.error)
      return { ok: false }
    }

    setError('')
    setRecovery(false)
    return { ok: true }
  }, [])

  // Выход из режима восстановления: ссылка устарела или пароль менять не нужно.
  const cancelRecovery = useCallback(() => {
    setError('')
    setRecovery(false)
    setUser(null)
    signOut()
  }, [])

  const clearError = useCallback(() => setError(''), [])

  return {
    user,
    loading,
    error,
    recovery,
    login,
    register,
    logout,
    requestReset,
    setNewPassword,
    cancelRecovery,
    clearError,
  }
}
