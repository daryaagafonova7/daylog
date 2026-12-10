import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.jsx'
import { MoodStickerShape } from './MoodSticker.jsx'

export const MOODS = [
  { value: 'good', label: 'Хорошо', modifier: 'mood-good' },
  { value: 'ok', label: 'Всё ровно', modifier: 'mood-ok' },
  { value: 'hard', label: 'Тяжело', modifier: 'mood-hard' },
]

export function getMood(value) {
  return MOODS.find((mood) => mood.value === value) ?? null
}

export default function MoodPicker({ value, onChange }) {
  return (
    <ToggleGroup
      type="single"
      value={value ?? ''}
      onValueChange={(nextValue) => onChange(nextValue || null)}
      className="mood-picker"
      data-has-value={value ? 'true' : 'false'}
      aria-label="Настроение дня"
    >
      {MOODS.map((mood) => (
        <ToggleGroupItem
          key={mood.value}
          value={mood.value}
          className={`mood-sticker ${mood.modifier}`}
        >
          <MoodStickerShape />
          <span className="mood-sticker__content">
            <span className="mood-sticker__label">{mood.label}</span>
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
