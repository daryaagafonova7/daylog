const STAR_POINTS =
  '94,48 70,39 75,21 57,26 48,8 39,26 23,23 26,39 2,48 26,57 21,75 39,70 48,90 57,70 73,73 70,57'

export function MoodStickerShape() {
  return (
    <svg
      className="mood-sticker__shape"
      viewBox="0 0 96 96"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <polygon className="mood-sticker__fill" points={STAR_POINTS} />
    </svg>
  )
}

export default function MoodSticker({ mood, compact = false }) {
  return (
    <span
      className={`mood-sticker mood-sticker--static ${compact ? 'mood-sticker--compact' : ''} ${mood.modifier}`}
    >
      <MoodStickerShape />
      <span className="mood-sticker__content">
        <span className="mood-sticker__label">{mood.label}</span>
      </span>
    </span>
  )
}
