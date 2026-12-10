import { Alert, AlertDescription } from './ui/alert.jsx'

function noticeText(notice, backupSaved) {
  if (notice === 'unavailable') {
    return 'Браузер не даёт сохранять данные. Записи останутся только до перезагрузки страницы.'
  }
  if (backupSaved) {
    return 'Не удалось прочитать сохранённые записи. Резервная копия сохранена в этом браузере, дневник начат с чистого листа.'
  }
  return 'Не удалось прочитать сохранённые записи. Резервную копию сохранить не удалось.'
}

export default function StorageNotice({ notice, backupSaved, sessionSaved = true }) {
  if (sessionSaved && !notice) return null

  return (
    <>
      {!sessionSaved ? (
        <Alert
          role="status"
          className="mb-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-3 text-[var(--color-text-primary)]"
        >
          <AlertDescription className="text-[13px] leading-[1.4] text-[var(--color-text-primary)]">
            Вход не сохранится после перезагрузки: браузер не даёт доступ к localStorage.
          </AlertDescription>
        </Alert>
      ) : null}

      {notice ? (
        <Alert
          role="status"
          className="mb-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-3 text-[var(--color-text-primary)]"
        >
          <AlertDescription className="text-[13px] leading-[1.4] text-[var(--color-text-primary)]">
            {noticeText(notice, backupSaved)}
          </AlertDescription>
        </Alert>
      ) : null}
    </>
  )
}
