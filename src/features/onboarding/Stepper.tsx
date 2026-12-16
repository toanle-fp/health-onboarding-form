import clsx from 'clsx'
import type { StepDefinition } from './steps'

interface StepperProps {
  steps: readonly StepDefinition[]
  index: number
  maxVisitedIndex: number
  onSelect(index: number): void
  /** Freezes navigation, e.g. while the registration is being submitted. */
  disabled?: boolean
}

export function Stepper({ steps, index, maxVisitedIndex, onSelect, disabled }: StepperProps) {
  return (
    <nav aria-label="Sign-up progress">
      <ol className="flex gap-2">
        {steps.map((step, i) => {
          const isCurrent = i === index
          const isReachable = !isCurrent && i <= maxVisitedIndex
          const content = (
            <>
              <span
                aria-hidden="true"
                className={clsx(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  isCurrent && 'bg-brand text-white',
                  !isCurrent && i <= maxVisitedIndex && 'bg-brand/15 text-brand-dark',
                  i > maxVisitedIndex && 'bg-slate-200 text-muted',
                )}
              >
                {i + 1}
              </span>
              {/* The accessible name is "Step N: Title" (so it contains the visible digit), and the
                  title stays in it on small screens where it is visually hidden. */}
              <span className="sr-only">Step {i + 1}:</span>{' '}
              <span className="sr-only text-sm md:not-sr-only">{step.title}</span>
              {i > maxVisitedIndex && <span className="sr-only"> (not started)</span>}
            </>
          )

          return (
            <li key={step.id} aria-current={isCurrent ? 'step' : undefined} className="flex-1">
              {isReachable ? (
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  disabled={disabled}
                  className="flex items-center gap-2 rounded-md text-left text-brand-dark underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:no-underline"
                >
                  {content}
                </button>
              ) : (
                <span
                  className={clsx(
                    'flex items-center gap-2',
                    isCurrent ? 'font-semibold text-ink' : 'text-muted',
                  )}
                >
                  {content}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
