import { useState } from 'react'
import { Input } from './ui/input.jsx'
import { Label } from './ui/label.jsx'
import { Textarea } from './ui/textarea.jsx'
import { Button } from './ui/button.jsx'
import {
  MAX_DIFFERENCE,
  MAX_TEXT,
  isEntryTextValid,
  normalizeDifference,
  normalizeEntryText,
} from '../lib/entryLimits.js'
import MoodPicker from './MoodPicker.jsx'

const SAVE_ERROR = 'Не удалось сохранить изменения. Попробуйте ещё раз.'

export default function EntryForm({
  initialEntry = null,
  submitLabel = 'Сохранить',
  onSubmit,
  onCancel = null,
}) {
  const [text, setText] = useState(initialEntry?.text ?? '')
  const [difference, setDifference] = useState(initialEntry?.difference ?? '')
  const [mood, setMood] = useState(initialEntry?.mood ?? null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const canSubmit = isEntryTextValid(text)

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return

    const cleanText = normalizeEntryText(text)
    if (!cleanText) {
      setError('Напишите хотя бы одну фразу о дне')
      return
    }

    setError('')
    setPending(true)
    try {
      // Форма закрывается только после ответа сервера.
      const saved = await onSubmit({
        text: cleanText,
        difference: normalizeDifference(difference),
        mood,
      })
      if (!saved) setError(SAVE_ERROR)
    } catch {
      setError(SAVE_ERROR)
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="entry-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <Label className="field__label" htmlFor="entry-text">
          Что запомнилось
        </Label>
        <Textarea
          id="entry-text"
          className="field__input field__textarea"
          value={text}
          maxLength={MAX_TEXT}
          rows={5}
          placeholder="Один момент, который хочется сохранить"
          onChange={(event) => {
            setText(event.target.value)
            if (error) setError('')
          }}
          required
        />
      </div>

      <div className="field">
        <Label className="field__label" htmlFor="entry-difference">
          Чем день отличался <span className="field__optional">— необязательно</span>
        </Label>
        <Input
          id="entry-difference"
          className="field__input"
          type="text"
          value={difference}
          maxLength={MAX_DIFFERENCE}
          onChange={(event) => setDifference(event.target.value)}
        />
      </div>

      <div className="field">
        <span className="field__label">Как прошёл день?</span>
        <MoodPicker value={mood} onChange={setMood} />
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form-actions">
        <Button
          type="submit"
          className="h-12 w-full rounded-full bg-[var(--color-accent)] text-[15px] font-semibold text-[var(--color-text-on-accent)] hover:opacity-90 disabled:bg-[var(--color-text-disabled)] disabled:opacity-100"
          disabled={!canSubmit || pending}
        >
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full rounded-full border-[1.5px] border-[var(--color-border)] bg-[var(--color-surface)] text-[15px] font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)]"
            onClick={onCancel}
          >
            Отмена
          </Button>
        ) : null}
      </div>
    </form>
  )
}
