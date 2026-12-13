/**
 * Русские тексты ошибок Supabase Auth.
 * Модуль намеренно не импортирует клиент Supabase: его можно тестировать без ключей и сети.
 */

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
