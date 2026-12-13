import { Alert, AlertDescription } from './ui/alert.jsx'

export default function StorageNotice({ loadError = null, saveError = null }) {
  if (!loadError && !saveError) return null

  const messages = [loadError, saveError].filter(Boolean)

  return (
    <>
      {messages.map((message) => (
        <Alert
          key={message}
          role="status"
          className="mb-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-3 text-[var(--color-text-primary)]"
        >
          <AlertDescription className="text-[13px] leading-[1.4] text-[var(--color-text-primary)]">
            {message}
          </AlertDescription>
        </Alert>
      ))}
    </>
  )
}
