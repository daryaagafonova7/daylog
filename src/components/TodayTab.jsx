import { useState } from 'react'
import { formatLongDate, todayKey } from '../lib/date.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import EntryCard from './EntryCard.jsx'
import EntryForm from './EntryForm.jsx'

export default function TodayTab({ today, entry, tomorrow, tomorrowEntry, onSave, onDeleteEntry }) {
  const [isEditing, setIsEditing] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const showForm = !entry || isEditing

  function handleSubmit(values) {
    // Ключ пересчитывается в момент сохранения: если полночь прошла,
    // запись не «прилипнет» к вчерашнему дню.
    onSave({ ...values, date: todayKey() })
    setIsEditing(false)
  }

  return (
    <section className="panel" aria-labelledby="today-title">
      <h1 className="today-date" id="today-title">
        {formatLongDate(today)}
      </h1>

      {showForm ? (
        <EntryForm
          key={entry ? `${entry.id}-edit` : 'new'}
          initialEntry={entry}
          submitLabel={entry ? 'Сохранить изменения' : 'Сохранить'}
          onSubmit={handleSubmit}
          onCancel={entry ? () => setIsEditing(false) : null}
        />
      ) : (
        <EntryCard
          entry={entry}
          onEdit={() => setIsEditing(true)}
          onDelete={() => setIsConfirmingDelete(true)}
        />
      )}

      {!showForm && !tomorrowEntry ? (
        <div className="tomorrow-hint" role="note">
          <p className="tomorrow-hint__date">{formatLongDate(tomorrow)}</p>
          <p className="tomorrow-hint__label">Заходи завтра</p>
        </div>
      ) : null}

      {isConfirmingDelete && entry ? (
        <ConfirmDialog
          title="Удалить запись?"
          message="Запись за сегодня будет удалена. Восстановить её будет нельзя."
          confirmLabel="Удалить"
          onConfirm={() => {
            onDeleteEntry(entry.id)
            setIsEditing(false)
            setIsConfirmingDelete(false)
          }}
          onCancel={() => setIsConfirmingDelete(false)}
        />
      ) : null}
    </section>
  )
}
