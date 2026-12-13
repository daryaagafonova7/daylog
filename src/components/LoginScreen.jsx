import { useState } from 'react'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import { PASSWORD_MIN_LENGTH } from '../lib/authErrors.js'
import { supabaseConfigError } from '../lib/supabase.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESET_SENT = 'Если почта зарегистрирована, мы отправили ссылку для сброса пароля.'
const CONFIRM_EMAIL = 'Проверьте почту и подтвердите аккаунт.'

export default function LoginScreen({
  onLogin,
  onRegister,
  onRequestReset,
  error,
  onClearError,
}) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [localError, setLocalError] = useState('')
  const [pending, setPending] = useState(false)

  const emailValue = email.trim()
  const isReset = mode === 'reset'
  const isRegister = mode === 'register'
  const canSubmit =
    emailValue.length > 0 &&
    (isReset || (isRegister ? password.length >= PASSWORD_MIN_LENGTH : password.length > 0))
  const shownError = localError || error

  function clearMessages() {
    setLocalError('')
    setNotice('')
    if (error) onClearError()
  }

  function switchMode(nextMode) {
    clearMessages()
    setMode(nextMode)
    setPassword('')
  }

  function handleEmailChange(event) {
    setEmail(event.target.value)
    clearMessages()
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value)
    clearMessages()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit || pending || supabaseConfigError) return

    setLocalError('')
    setNotice('')
    if (error) onClearError()

    if (!EMAIL_PATTERN.test(emailValue)) {
      setLocalError('Проверьте адрес почты')
      return
    }

    if (mode === 'register' && password.length < PASSWORD_MIN_LENGTH) {
      setLocalError(`Пароль должен быть не короче ${PASSWORD_MIN_LENGTH} символов`)
      return
    }

    setPending(true)
    try {
      if (mode === 'login') {
        const result = await onLogin(emailValue, password)
        if (!result.ok) setPassword('')
        return
      }

      if (mode === 'register') {
        const result = await onRegister(emailValue, password)
        if (result.alreadyRegistered) {
          setNotice('Эта почта уже зарегистрирована. Войдите.')
          setMode('login')
          setPassword('')
          return
        }
        if (result.needsConfirmation) {
          setNotice(CONFIRM_EMAIL)
          setPassword('')
        }
        return
      }

      const result = await onRequestReset(emailValue)
      if (result.ok) setNotice(RESET_SENT)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="app">
      <div className="app-glow" aria-hidden="true" />

      <header className="app-header">
        <p className="app-kicker">Дневник воспоминаний</p>
      </header>

      <main className="auth-card" aria-labelledby="auth-title">
        <h1 className="auth-title" id="auth-title">
          {mode === 'login' ? 'Вход' : mode === 'register' ? 'Регистрация' : 'Восстановление пароля'}
        </h1>

        {mode === 'login' ? (
          <p className="auth-subtitle">Войдите, чтобы открыть свой дневник.</p>
        ) : null}

        {supabaseConfigError ? (
          <p className="form-error" role="alert">
            {supabaseConfigError}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <Label className="field__label" htmlFor="auth-email">
              Почта
            </Label>
            <Input
              id="auth-email"
              className="field__input"
              type="email"
              inputMode="email"
              value={email}
              autoComplete="email"
              autoFocus
              aria-invalid={shownError ? 'true' : 'false'}
              aria-describedby={shownError ? 'auth-error' : undefined}
              onChange={handleEmailChange}
            />
          </div>

          {isReset ? null : (
            <div className="field">
              <Label className="field__label" htmlFor="auth-password">
                Пароль
              </Label>
              <Input
                id="auth-password"
                className="field__input"
                type="password"
                value={password}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                aria-invalid={shownError ? 'true' : 'false'}
                aria-describedby={shownError ? 'auth-error' : undefined}
                onChange={handlePasswordChange}
              />
              {mode === 'register' ? (
                <p className="field__hint">Минимум {PASSWORD_MIN_LENGTH} символов.</p>
              ) : (
                <div className="auth-link-row">
                  <button
                    type="button"
                    className="auth-link"
                    onClick={() => switchMode('reset')}
                  >
                    Забыл пароль
                  </button>
                </div>
              )}
            </div>
          )}

          {notice ? (
            <p className="auth-note" role="status">
              {notice}
            </p>
          ) : null}

          {shownError ? (
            <p className="form-error" id="auth-error" role="alert">
              {shownError}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-12 w-full rounded-full bg-[var(--color-accent)] text-[15px] font-semibold text-[var(--color-text-on-accent)] hover:opacity-90 disabled:bg-[var(--color-text-disabled)] disabled:opacity-100"
            disabled={!canSubmit || pending || Boolean(supabaseConfigError)}
          >
            {mode === 'login' ? 'Войти' : mode === 'register' ? 'Зарегистрироваться' : 'Отправить ссылку'}
          </Button>
        </form>

        <div className="auth-links">
          {mode === 'login' ? (
            <button type="button" className="auth-link" onClick={() => switchMode('register')}>
              Создать аккаунт
            </button>
          ) : null}
          {mode === 'register' ? (
            <button type="button" className="auth-link" onClick={() => switchMode('login')}>
              Уже есть аккаунт? Войти
            </button>
          ) : null}
          {isReset ? (
            <button type="button" className="auth-link" onClick={() => switchMode('login')}>
              Назад ко входу
            </button>
          ) : null}
        </div>
      </main>
    </div>
  )
}
