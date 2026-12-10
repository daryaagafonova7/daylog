import { useState } from 'react'
import { Button } from './ui/button.jsx'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'

export default function LoginScreen({ onLogin, error, onClearError }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const canSubmit = username.trim().length > 0 && password.length > 0

  function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit) return

    const success = onLogin(username, password)
    if (!success) setPassword('')
  }

  function handleUsernameChange(event) {
    setUsername(event.target.value)
    if (error) onClearError()
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value)
    if (error) onClearError()
  }

  return (
    <div className="app">
      <div className="app-glow" aria-hidden="true" />

      <header className="app-header">
        <p className="app-kicker">Дневник воспоминаний</p>
      </header>

      <main className="auth-card" aria-labelledby="auth-title">
        <h1 className="auth-title" id="auth-title">
          Вход
        </h1>
        <p className="auth-subtitle">Учебная имитация входа: данные никуда не отправляются.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <Label className="field__label" htmlFor="auth-username">
              Имя пользователя
            </Label>
            <Input
              id="auth-username"
              className="field__input"
              value={username}
              autoComplete="username"
              autoFocus
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'auth-error' : undefined}
              onChange={handleUsernameChange}
            />
          </div>

          <div className="field">
            <Label className="field__label" htmlFor="auth-password">
              Пароль
            </Label>
            <Input
              id="auth-password"
              className="field__input"
              type="password"
              value={password}
              autoComplete="current-password"
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'auth-error' : undefined}
              onChange={handlePasswordChange}
            />
          </div>

          {error ? (
            <p className="form-error" id="auth-error" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="h-12 w-full rounded-full bg-[var(--color-accent)] text-[15px] font-semibold text-[var(--color-text-on-accent)] hover:opacity-90 disabled:bg-[var(--color-text-disabled)] disabled:opacity-100"
            disabled={!canSubmit}
          >
            Войти
          </Button>
        </form>

        <p className="auth-hint">Демо-доступ: demo / demo1234</p>
      </main>
    </div>
  )
}
