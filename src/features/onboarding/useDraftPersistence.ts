import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { clearDraft, getSessionStorage, saveDraft } from './draftStorage'
import { EMPTY_REGISTRATION, type RegistrationData, type RegistrationFormValues } from './schema'
import type { WizardPosition } from './useWizardNavigation'

const SAVE_DELAY_MS = 300

function isDeepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => isDeepEqual(item, b[i]))
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const aKeys = Object.keys(a)
    return (
      aKeys.length === Object.keys(b).length &&
      aKeys.every((key) => isDeepEqual(a[key as keyof typeof a], b[key as keyof typeof b]))
    )
  }
  return false
}

/**
 * Keeps a draft of the form in sessionStorage so a refresh never loses progress:
 * debounced on every change, and immediately on step change, on pagehide and on unmount.
 * An untouched form on the first step (still equal to `pristine`, e.g. empty or only the
 * account details) is never saved. discard() deletes the draft and stops
 * all later saves for the life of the hook (used after a successful submit).
 */
export function useDraftPersistence(
  form: UseFormReturn<RegistrationFormValues, unknown, RegistrationData>,
  nav: WizardPosition,
  pristine: RegistrationFormValues = EMPTY_REGISTRATION,
): { flush(): void; discard(): void } {
  const navRef = useRef(nav)
  const discardedRef = useRef(false)
  const timerRef = useRef<number | undefined>(undefined)
  const pristineRef = useRef(pristine)

  // Layout effect: the step is up to date before any timer or pagehide can read it.
  useLayoutEffect(() => {
    navRef.current = { index: nav.index, maxVisitedIndex: nav.maxVisitedIndex }
    pristineRef.current = pristine
  })

  const flush = useCallback(() => {
    window.clearTimeout(timerRef.current)
    timerRef.current = undefined
    if (discardedRef.current) return

    const storage = getSessionStorage()
    const { termsAccepted: _terms, ...values } = form.getValues()
    const { index, maxVisitedIndex } = navRef.current
    const { termsAccepted: _pristineTerms, ...pristineValues } = pristineRef.current
    if (index === 0 && isDeepEqual(values, pristineValues)) {
      clearDraft(storage)
      return
    }
    saveDraft(storage, { version: 1, stepIndex: index, maxVisitedIndex, values })
  }, [form])

  useEffect(() => {
    const subscription = form.watch(() => {
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(flush, SAVE_DELAY_MS)
    })
    return () => subscription.unsubscribe()
  }, [form, flush])

  useEffect(() => {
    flush()
  }, [nav.index, nav.maxVisitedIndex, flush])

  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  const discard = useCallback(() => {
    discardedRef.current = true
    window.clearTimeout(timerRef.current)
    timerRef.current = undefined
    clearDraft(getSessionStorage())
  }, [])

  return { flush, discard }
}
