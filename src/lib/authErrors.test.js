import { describe, expect, it } from 'vitest'
import { PASSWORD_MIN_LENGTH, mapAuthError } from './authErrors.js'

const MESSAGES = {
  invalidCredentials: 'Неверная почта или пароль',
  emailNotConfirmed: 'Почта не подтверждена. Проверьте письмо и перейдите по ссылке.',
  emailInvalid: 'Проверьте адрес почты',
  alreadyRegistered: 'Эта почта уже зарегистрирована. Войдите.',
  weakPassword: 'Пароль должен быть не короче 6 символов',
  emailRateLimit: 'Слишком много писем за короткое время. Попробуйте позже.',
  requestRateLimit: 'Слишком много попыток. Подождите немного и попробуйте снова.',
  signupDisabled: 'Регистрация сейчас недоступна.',
  recovery: 'Ссылка устарела. Запросите новое письмо для сброса пароля.',
  network: 'Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.',
  unknown: 'Не удалось выполнить действие. Попробуйте ещё раз.',
}

describe('mapAuthError: коды Supabase', () => {
  it('переводит неверную пару', () => {
    expect(mapAuthError({ code: 'invalid_credentials' })).toBe(MESSAGES.invalidCredentials)
  })

  it('переводит ошибки почты, регистрации и слабого пароля', () => {
    expect(mapAuthError({ code: 'email_not_confirmed' })).toBe(MESSAGES.emailNotConfirmed)
    expect(mapAuthError({ code: 'email_address_invalid' })).toBe(MESSAGES.emailInvalid)
    expect(mapAuthError({ code: 'user_already_exists' })).toBe(MESSAGES.alreadyRegistered)
    expect(mapAuthError({ code: 'weak_password' })).toBe(MESSAGES.weakPassword)
  })

  it('переводит устаревшую или неверную ссылку сброса', () => {
    expect(mapAuthError({ code: 'session_not_found' })).toBe(MESSAGES.recovery)
    expect(mapAuthError({ code: 'invalid_token' })).toBe(MESSAGES.recovery)
  })

  it('переводит лимиты писем и попыток', () => {
    expect(mapAuthError({ code: 'over_email_send_rate_limit' })).toBe(MESSAGES.emailRateLimit)
    expect(mapAuthError({ code: 'over_request_rate_limit' })).toBe(MESSAGES.requestRateLimit)
  })

  it('переводит отключённую регистрацию', () => {
    expect(mapAuthError({ code: 'signup_disabled' })).toBe(MESSAGES.signupDisabled)
  })
})

describe('mapAuthError: сообщения без code', () => {
  it.each([
    ['Invalid login credentials', MESSAGES.invalidCredentials],
    ['Email not confirmed', MESSAGES.emailNotConfirmed],
    ['User already registered', MESSAGES.alreadyRegistered],
    ['Password should be at least 6 characters', MESSAGES.weakPassword],
    ['rate limit exceeded', MESSAGES.emailRateLimit],
    ['Too many requests', MESSAGES.emailRateLimit],
    ['Auth session missing!', MESSAGES.recovery],
    ['Invalid JWT', MESSAGES.recovery],
    ['token has expired', MESSAGES.recovery],
    ['Failed to fetch', MESSAGES.network],
    ['NetworkError when attempting to fetch resource.', MESSAGES.network],
  ])('распознаёт «%s»', (message, expected) => {
    expect(mapAuthError(new Error(message))).toBe(expected)
  })

  it('распознаёт сообщение в верхнем регистре', () => {
    expect(mapAuthError({ message: 'INVALID LOGIN CREDENTIALS' })).toBe(
      MESSAGES.invalidCredentials,
    )
  })

  it('ставит код выше сообщения', () => {
    expect(
      mapAuthError({ code: 'invalid_credentials', message: 'Failed to fetch' }),
    ).toBe(MESSAGES.invalidCredentials)
  })
})

describe('mapAuthError: неизвестные значения', () => {
  it('возвращает общий русский текст для null, undefined и пустого объекта', () => {
    expect(mapAuthError(null)).toBe(MESSAGES.unknown)
    expect(mapAuthError(undefined)).toBe(MESSAGES.unknown)
    expect(mapAuthError({})).toBe(MESSAGES.unknown)
    expect(mapAuthError(new Error('Something unexpected'))).toBe(MESSAGES.unknown)
  })

  it('не оставляет английских слов в результате', () => {
    const results = [
      mapAuthError({ code: 'invalid_credentials' }),
      mapAuthError({ code: 'email_not_confirmed' }),
      mapAuthError({ code: 'weak_password' }),
      mapAuthError(new Error('Failed to fetch')),
      mapAuthError(new Error('Something unexpected')),
    ]

    for (const result of results) {
      expect(result).not.toMatch(/invalid|password|email|fetch|network/i)
    }
  })
})

describe('PASSWORD_MIN_LENGTH', () => {
  it('совпадает с политикой Supabase по умолчанию', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(6)
  })
})
