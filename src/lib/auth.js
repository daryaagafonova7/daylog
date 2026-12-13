import { PASSWORD_MIN_LENGTH, mapAuthError } from './authErrors.js'
import { supabase, supabaseConfigError } from './supabase.js'

// Публичный API модуля не меняется: экраны и тесты могут брать эти значения отсюда.
export { PASSWORD_MIN_LENGTH, mapAuthError }

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim() : ''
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
    // BASE_URL учитывает подпапку GitHub Pages: /daylog/.
    redirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href,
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
