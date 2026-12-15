import { Button } from '../../components/ui/Button'

interface RestoredNoticeProps {
  onDismiss(): void
}

export function RestoredNotice({ onDismiss }: RestoredNoticeProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-brand/30 bg-brand/5 px-4 py-3">
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- role="status" on a <p> is better supported by screen readers than <output>. */}
      <p role="status" className="text-sm text-ink">
        We&apos;ve restored your progress from earlier in this tab.
      </p>
      <Button variant="secondary" onClick={onDismiss} className="shrink-0 px-3 py-1 text-sm">
        Dismiss
      </Button>
    </div>
  )
}
