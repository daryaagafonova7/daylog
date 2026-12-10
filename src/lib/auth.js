const AUTH_KEY = 'daylog.auth.v1'

// Учебная имитация входа: один вымышленный аккаунт.
// Это не защита данных: пароль виден в исходниках, а флаг входа можно изменить в DevTools.
export const MOCK_CREDENTIALS = {
  username: 'demo',
  password: 'demo1234',
}

export function checkCredentials(username, password) {
  return (
    typeof username === 'string' &&
    typeof password === 'string' &&
    username.trim() === MOCK_CREDENTIALS.username &&
    password === MOCK_CREDENTIALS.password
  )
}

function isValidSession(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    value.username === MOCK_CREDENTIALS.username
  )
}

/** Читает сессию; при любой проблеме возвращает null. */
export function readSession() {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return isValidSession(parsed) ? parsed : null
  } catch {
    return null
  }
}

/** Сохраняет сессию. Возвращает false, если браузер не даёт доступ к localStorage. */
export function writeSession(username) {
  try {
    localStorage.setItem(
      AUTH_KEY,
      JSON.stringify({ username, loggedInAt: new Date().toISOString() }),
    )
    return true
  } catch {
    return false
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(AUTH_KEY)
  } catch {
    /* ignore */
  }
}
