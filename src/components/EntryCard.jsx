import { Trash2 } from 'lucide-react'
import { Card, CardContent } from './ui/card.jsx'
import { Button } from './ui/button.jsx'
import { formatLongDate } from '../lib/date.js'
import { getMood } from './MoodPicker.jsx'
import MoodSticker from './MoodSticker.jsx'

export default function EntryCard({ entry, onEdit = null, onDelete = null }) {
  const mood = entry.mood ? getMood(entry.mood) : null

  return (
    <Card className="relative gap-0 overflow-visible rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-0 shadow-[var(--shadow-card)] ring-0">
      <CardContent className="p-4">
        <time
          className="block text-[13px] leading-[1.4] text-[var(--color-text-secondary)]"
          dateTime={entry.date}
        >
          {formatLongDate(entry.date)}
        </time>

        <p className="mt-2 whitespace-pre-wrap text-base leading-[1.6] text-[var(--color-text-primary)] [overflow-wrap:anywhere]">
          {entry.text}
        </p>

        {entry.difference ? (
          <p className="mt-3 border-t border-dashed border-[var(--color-border)] pt-3 text-[13px] italic leading-[1.4] text-[var(--color-text-secondary)] [overflow-wrap:anywhere]">
            <span className="not-italic">Чем отличался:</span> {entry.difference}
          </p>
        ) : null}

        {onEdit || onDelete ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {onEdit ? (
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-[13px] font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent)] hover:no-underline"
                onClick={onEdit}
              >
                Редактировать
              </Button>
            ) : null}
            {onDelete ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Удалить"
                title="Удалить"
                className="h-9 w-9 rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text-primary)]"
                onClick={onDelete}
              >
                <Trash2 className="size-[18px]" />
              </Button>
            ) : null}
          </div>
        ) : null}

      </CardContent>

      {mood ? (
        <div className="entry-card__sticker">
          <MoodSticker mood={mood} compact />
        </div>
      ) : null}
    </Card>
  )
}
