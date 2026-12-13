import { supabase, supabaseConfigError } from './supabase.js'

/** Минимальная длина пароля — как в настройках Supabase по умолчанию. */
export const PASSWORD_MIN_LENGTH = 6

const RECOVERY_ERROR = 'Ссылка устарела. Запросите новое письмо для сброса пароля.'
const NETWORK_ERROR = 'Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.'
const UNKNOWN_ERROR = 'Не удалось выполнить действие. Попробуйте ещё раз.'

const ERROR_BY_CODE = {
  invalid_credentials: 'Неверная почта или пароль',
  email_not_confirmed: 'Почта не подтверждена. Проверьте письмо и перейдите по ссылке.',
  email_address_invalid: 'Проверьте адрес почты',
  user_already_exists: 'Эта почта уже зарегистрирована. Войдите.',
  weak_password: `Пароль должен быть не короче ${PASSWORD_MIN_LENGTH} символов`,
  over_email_send_rate_limit: 'Слишком много писем за короткое время. Попробуйте позже.',
  over_request_rate_limit: 'Слишком много попыток. Подождите немного и попробуйте снова.',
  signup_disabled: 'Регистрация сейчас недоступна.',
  session_not_found: RECOVERY_ERROR,
  invalid_token: RECOVERY_ERROR,
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim() : ''
}

/** Переводит ошибку Supabase в понятный русский текст. */
export function mapAuthError(error) {
  const code = error?.code
  if (code && ERROR_BY_CODE[code]) return ERROR_BY_CODE[code]

  const message = error?.message ?? ''
  if (/invalid login credentials/i.test(message)) return ERROR_BY_CODE.invalid_credentials
  if (/email not confirmed/i.test(message)) return ERROR_BY_CODE.email_not_confirmed
  if (/user already registered/i.test(message)) return ERROR_BY_CODE.user_already_exists
  if (/password should be at least|weak.?password/i.test(message)) return ERROR_BY_CODE.weak_password
  if (/rate limit|too many requests/i.test(message)) return ERROR_BY_CODE.over_email_send_rate_limit
  if (/auth session missing|invalid (jwt|token)|token has expired/i.test(message)) {
    return RECOVERY_ERROR
  }
  if (/failed to fetch|network|load failed|fetch failed/i.test(message)) return NETWORK_ERROR
  return UNKNOWN_ERROR
}

/** Ждёт ответа сервера и возвращает сессию (или ошибку текстом). */
export async function signIn(email, password) {
  if (!supabase) return { error: supabaseConfigError }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizeEmail(email),
    password,
  })

  if (error) return { error: mapAuthError(error) }
  return { session: data.session, user: data.user, error: null }
}

/**
 * Регистрация. `needsConfirmation` — сессии нет, включено подтверждение почты.
 * `alreadyRegistered` — Supabase вернул «пустого» пользователя без способов входа.
 */
export async function signUp(email, password) {
  if (!supabase) return { error: supabaseConfigError }

  const { data, error } = await supabase.auth.signUp({
    email: normalizeEmail(email),
    password,
  })

  if (error) return { error: mapAuthError(error) }

  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { alreadyRegistered: true, error: null }
  }

  return {
    session: data.session,
    user: data.user,
    needsConfirmation: !data.session,
    error: null,
  }
}

export async function signOut() {
  if (!supabase) return
  try {
    await supabase.auth.signOut()
  } catch {
    /* выходить нужно в любом случае — состояние очистит подписка */
  }
}

/** Восстановленная сессия или null. Ошибки не всплывают наружу. */
export async function getSession() {
  if (!supabase) return null
  try {
    const { data } = await supabase.auth.getSession()
    return data.session ?? null
  } catch {
    return null
  }
}

/** Подписка на события Supabase Auth; возвращает функцию отписки. */
export function onAuthChange(callback) {
  if (!supabase) return () => {}

  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session)
  })

  return () => data.subscription.unsubscribe()
}

/**
 * Признак перехода по ссылке из письма о сбросе пароля.
 * Нужен до первого события Supabase, чтобы не мелькнул экран входа.
 */
export function isRecoveryRedirect() {
  if (typeof window === 'undefined') return false

  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  if (hashParams.get('type') === 'recovery') return true

  const searchParams = new URLSearchParams(window.location.search)
  return searchParams.get('type') === 'recovery'
}

/** Письмо со ссылкой на сброс пароля. Возвращает на текущий адрес приложения. */
export async function requestPasswordReset(email) {
  if (!supabase) return { error: supabaseConfigError }

  const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
    redirectTo: window.location.origin,
  })

  if (error) return { error: mapAuthError(error) }
  return { error: null }
}

/** Сохраняет новый пароль в текущей сессии восстановления. */
export async function updatePassword(password) {
  if (!supabase) return { error: supabaseConfigError }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: mapAuthError(error) }
  return { error: null }
}
