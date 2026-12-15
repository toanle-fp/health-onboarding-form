import { useCallback, useState } from 'react'

export interface WizardPosition {
  index: number
  maxVisitedIndex: number
}

export interface WizardNavigation extends WizardPosition {
  isFirst: boolean
  isLast: boolean
  next(): void
  back(): void
  goTo(index: number): void
  /** Back to the first step, forgetting which steps were visited. */
  reset(): void
}

export function useWizardNavigation(
  stepCount: number,
  initial: WizardPosition = { index: 0, maxVisitedIndex: 0 },
): WizardNavigation {
  const [position, setPosition] = useState<WizardPosition>(initial)

  const next = useCallback(() => {
    setPosition(({ index, maxVisitedIndex }) => {
      const nextIndex = Math.min(index + 1, stepCount - 1)
      return { index: nextIndex, maxVisitedIndex: Math.max(maxVisitedIndex, nextIndex) }
    })
  }, [stepCount])

  const back = useCallback(() => {
    setPosition((current) => ({ ...current, index: Math.max(current.index - 1, 0) }))
  }, [])

  const goTo = useCallback((target: number) => {
    setPosition((current) =>
      target < 0 || target > current.maxVisitedIndex ? current : { ...current, index: target },
    )
  }, [])

  const reset = useCallback(() => {
    setPosition({ index: 0, maxVisitedIndex: 0 })
  }, [])

  return {
    ...position,
    isFirst: position.index === 0,
    isLast: position.index === stepCount - 1,
    next,
    back,
    goTo,
    reset,
  }
}
