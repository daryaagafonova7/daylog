import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.jsx'
import { Button } from './ui/button.jsx'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Очистить',
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog open onOpenChange={(open) => (open ? null : onCancel())}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[320px] gap-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 ring-0 sm:max-w-[320px] sm:rounded-xl"
      >
        <DialogHeader className="gap-2">
          <DialogTitle className="text-[15px] font-semibold leading-[1.3] text-[var(--color-text-primary)]">
            {title}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[1.4] text-[var(--color-text-secondary)]">
            {message}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-0 mb-0 flex-row justify-end gap-2 border-0 bg-transparent p-0 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full border-[1.5px] border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-[15px] font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)]"
            onClick={onCancel}
          >
            Отмена
          </Button>
          <Button
            type="button"
            className="h-11 rounded-full bg-[var(--color-text-primary)] px-4 text-[15px] font-semibold text-[var(--color-text-on-accent)] hover:bg-black"
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
