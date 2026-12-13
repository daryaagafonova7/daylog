import { useState } from 'react'
import { formatLongDate, todayKey } from '../lib/date.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import EntryCard from './EntryCard.jsx'
import EntryForm from './EntryForm.jsx'

export default function TodayTab({
  today,
  entry,
  tomorrow,
  tomorrowEntry,
  loading = false,
  onSave,
  onDeleteEntry,
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const showForm = !entry || isEditing

  async function handleSubmit(values) {
    // Ключ пересчитывается в момент сохранения: если полночь прошла,
    // запись не «прилипнет» к вчерашнему дню.
    const saved = await onSave({ ...values, date: todayKey() })
    if (saved) setIsEditing(false)
    return saved
  }

  return (
    <section className="panel" aria-labelledby="today-title">
      <h1 className="today-date" id="today-title">
        {formatLongDate(today)}
      </h1>

      {loading ? null : showForm ? (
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

      {!loading && !showForm && !tomorrowEntry ? (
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
          onConfirm={async () => {
            const deleted = await onDeleteEntry(entry.id)
            if (deleted) setIsEditing(false)
            setIsConfirmingDelete(false)
          }}
          onCancel={() => setIsConfirmingDelete(false)}
        />
      ) : null}
    </section>
  )
}
