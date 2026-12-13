import { useMemo, useState } from 'react'
import { formatShortDate } from '../lib/date.js'
import { Button } from './ui/button.jsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import EntryCard from './EntryCard.jsx'
import EntryForm from './EntryForm.jsx'

export default function HistoryTab({
  entries,
  loading = false,
  onSave,
  onDeleteEntry,
  onClearAll,
  onGoToToday,
}) {
  const [editingId, setEditingId] = useState(null)
  const [deletingEntry, setDeletingEntry] = useState(null)
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
    [entries],
  )

  async function handleSubmit(entry, values) {
    const saved = await onSave({ ...values, date: entry.date })
    if (saved) setEditingId(null)
    return saved
  }

  const clearMessage = `Всего записей: ${sortedEntries.length}. Демо-записи и всё, что вы написали, будут удалены. Отменить это действие нельзя.`

  return (
    <section className="panel" aria-labelledby="history-title">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-[15px] font-semibold leading-[1.3]" id="history-title">
          История
        </h1>

        {sortedEntries.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Действия с историей"
                className="h-9 w-9 rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)]"
              >
                <span aria-hidden="true" className="text-xl leading-none">
                  ⋯
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-auto min-w-[180px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-[var(--shadow-dialog)]"
            >
              <DropdownMenuItem
                className="rounded-lg px-3 py-2 text-[13px] text-[var(--color-text-primary)] focus:bg-[var(--color-surface-alt)] focus:text-[var(--color-text-primary)]"
                onSelect={() => setIsConfirmingClear(true)}
              >
                Очистить всё
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {loading ? null : sortedEntries.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">Пока пусто</p>
          <p className="empty-state__text">
            Начните с вкладки «Сегодня»: запишите один момент дня и то, чем он отличался.
          </p>
          <Button
            type="button"
            className="mt-4 h-11 rounded-full bg-[var(--color-accent)] px-6 text-[15px] font-semibold text-[var(--color-text-on-accent)] hover:opacity-90"
            onClick={onGoToToday}
          >
            Записать сегодня
          </Button>
        </div>
      ) : (
        <div className="entry-list">
          {sortedEntries.map((entry) =>
            editingId === entry.id ? (
              <div key={entry.id}>
                <EntryForm
                  initialEntry={entry}
                  submitLabel="Сохранить изменения"
                  onSubmit={(values) => handleSubmit(entry, values)}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
              <EntryCard
                key={entry.id}
                entry={entry}
                onEdit={() => setEditingId(entry.id)}
                onDelete={() => setDeletingEntry(entry)}
              />
            ),
          )}
        </div>
      )}

      {isConfirmingClear ? (
        <ConfirmDialog
          title="Очистить все записи?"
          message={clearMessage}
          confirmLabel="Очистить"
          onConfirm={async () => {
            const cleared = await onClearAll()
            if (cleared) setEditingId(null)
            setIsConfirmingClear(false)
          }}
          onCancel={() => setIsConfirmingClear(false)}
        />
      ) : null}

      {deletingEntry ? (
        <ConfirmDialog
          title="Удалить запись?"
          message={`Запись от ${formatShortDate(deletingEntry.date)} будет удалена. Восстановить её будет нельзя.`}
          confirmLabel="Удалить"
          onConfirm={async () => {
            const deleted = await onDeleteEntry(deletingEntry.id)
            if (deleted && editingId === deletingEntry.id) setEditingId(null)
            setDeletingEntry(null)
          }}
          onCancel={() => setDeletingEntry(null)}
        />
      ) : null}
    </section>
  )
}
