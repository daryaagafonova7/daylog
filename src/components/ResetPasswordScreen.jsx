import { useState } from 'react'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import { PASSWORD_MIN_LENGTH } from '../lib/authErrors.js'

export default function ResetPasswordScreen({ onSave, onCancel = null, error, onClearError }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [localError, setLocalError] = useState('')
  const [pending, setPending] = useState(false)

  const shownError = localError || error
  const canSubmit =
    password.length >= PASSWORD_MIN_LENGTH && confirmation.length >= PASSWORD_MIN_LENGTH

  function clearMessages() {
    setLocalError('')
    if (error) onClearError()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit || pending) return

    if (password !== confirmation) {
      setLocalError('Пароли не совпадают')
      return
    }

    setLocalError('')
    if (error) onClearError()

    setPending(true)
    try {
      await onSave(password)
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

      <main className="auth-card" aria-labelledby="reset-title">
        <h1 className="auth-title" id="reset-title">
          Новый пароль
        </h1>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <Label className="field__label" htmlFor="reset-password">
              Новый пароль
            </Label>
            <Input
              id="reset-password"
              className="field__input"
              type="password"
              value={password}
              autoComplete="new-password"
              autoFocus
              aria-invalid={shownError ? 'true' : 'false'}
              aria-describedby={shownError ? 'reset-error' : undefined}
              onChange={(event) => {
                setPassword(event.target.value)
                clearMessages()
              }}
            />
            <p className="field__hint">Минимум {PASSWORD_MIN_LENGTH} символов.</p>
          </div>

          <div className="field">
            <Label className="field__label" htmlFor="reset-confirmation">
              Повторите пароль
            </Label>
            <Input
              id="reset-confirmation"
              className="field__input"
              type="password"
              value={confirmation}
              autoComplete="new-password"
              aria-invalid={shownError ? 'true' : 'false'}
              aria-describedby={shownError ? 'reset-error' : undefined}
              onChange={(event) => {
                setConfirmation(event.target.value)
                clearMessages()
              }}
            />
          </div>

          {shownError ? (
            <p className="form-error" id="reset-error" role="alert">
              {shownError}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-12 w-full rounded-full bg-[var(--color-accent)] text-[15px] font-semibold text-[var(--color-text-on-accent)] hover:opacity-90 disabled:bg-[var(--color-text-disabled)] disabled:opacity-100"
            disabled={!canSubmit || pending}
          >
            Сохранить пароль
          </Button>
        </form>

        {onCancel ? (
          <div className="auth-links">
            <button type="button" className="auth-link" onClick={onCancel}>
              Вернуться ко входу
            </button>
          </div>
        ) : null}
      </main>
    </div>
  )
}
