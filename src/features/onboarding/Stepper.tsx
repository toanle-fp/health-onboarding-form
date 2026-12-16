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

/**
 * complete: the member moved on from it, so it passed validation.
 * reached: the furthest step opened, not finished yet. upcoming: not opened yet.
 */
type StepStatus = 'current' | 'complete' | 'reached' | 'upcoming'

function statusOf(i: number, index: number, maxVisitedIndex: number): StepStatus {
  if (i === index) return 'current'
  if (i < maxVisitedIndex) return 'complete'
  if (i === maxVisitedIndex) return 'reached'
  return 'upcoming'
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.5l3 3 6-6.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Stepper({ steps, index, maxVisitedIndex, onSelect, disabled }: StepperProps) {
  return (
    <nav aria-label="Sign-up progress">
      <ol className="flex">
        {steps.map((step, i) => {
          const status = statusOf(i, index, maxVisitedIndex)
          const isLast = i === steps.length - 1
          const content = (
            <>
              <span
                aria-hidden="true"
                data-testid="step-marker"
                className={clsx(
                  'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  status === 'current' && 'bg-brand text-white ring-4 ring-brand/20',
                  status === 'complete' && 'bg-brand text-white',
                  status === 'reached' && 'border-2 border-brand bg-white text-brand-dark',
                  status === 'upcoming' && 'border-2 border-slate-300 bg-white text-muted',
                )}
              >
                {status === 'complete' ? <CheckIcon /> : i + 1}
              </span>
              {/* The accessible name is "Step N: Title", so it contains the number shown until the
                  step is completed, and the title stays in it on small screens where it is hidden. */}
              <span className="sr-only">Step {i + 1}:</span>{' '}
              <span className="sr-only text-center text-sm md:not-sr-only">{step.title}</span>
              {status === 'upcoming' && <span className="sr-only"> (not started)</span>}
            </>
          )

          return (
            <li
              key={step.id}
              aria-current={status === 'current' ? 'step' : undefined}
              className="relative flex flex-1 justify-center"
            >
              {/* The line to the next step: filled once the member has reached that step. */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={clsx(
                    'absolute top-3.25 right-[calc(-50%+1.25rem)] left-[calc(50%+1.25rem)] h-0.5 rounded-full',
                    i + 1 <= maxVisitedIndex ? 'bg-brand' : 'bg-slate-200',
                  )}
                />
              )}
              {status !== 'current' && status !== 'upcoming' ? (
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  disabled={disabled}
                  className="flex flex-col items-center gap-2 rounded-md px-1 text-brand-dark underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:no-underline"
                >
                  {content}
                </button>
              ) : (
                <span
                  className={clsx(
                    'flex flex-col items-center gap-2 px-1',
                    status === 'current' ? 'font-semibold text-ink' : 'text-muted',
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
