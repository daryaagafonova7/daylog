import { useCallback, useState } from 'react'
import {
  MOCK_CREDENTIALS,
  checkCredentials,
  clearSession,
  readSession,
  writeSession,
} from '../lib/auth.js'

export function useAuth() {
  const [user, setUser] = useState(readSession)
  const [error, setError] = useState('')
  const [sessionSaved, setSessionSaved] = useState(true)

  const login = useCallback((username, password) => {
    if (!checkCredentials(username, password)) {
      setError('Неверное имя пользователя или пароль')
      return false
    }

    setError('')
    setSessionSaved(writeSession(MOCK_CREDENTIALS.username))
    setUser({
      username: MOCK_CREDENTIALS.username,
      loggedInAt: new Date().toISOString(),
    })
    return true
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setError('')
    setUser(null)
  }, [])

  const clearError = useCallback(() => setError(''), [])

  return { user, error, sessionSaved, login, logout, clearError }
}
