import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FormProvider, useForm, type Resolver } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { clearDraft, getSessionStorage, loadDraft } from './draftStorage'
import { RestoredNotice } from './RestoredNotice'
import {
  EMPTY_REGISTRATION,
  getStepSchema,
  type RegistrationData,
  type RegistrationFormValues,
} from './schema'
import { Stepper } from './Stepper'
import { STEPS } from './steps'
import { useDraftPersistence } from './useDraftPersistence'
import { useWizardNavigation } from './useWizardNavigation'

const START_OVER_CONFIRMATION = 'Clear everything you have entered and start again?'

export function OnboardingWizard() {
  // Read once, before the form is created, so a refresh lands on the same step with the same values.
  const [draft] = useState(() => loadDraft(getSessionStorage()))
  const [showRestoredNotice, setShowRestoredNotice] = useState(draft !== null)
  const nav = useWizardNavigation(
    STEPS.length,
    draft ? { index: draft.stepIndex, maxVisitedIndex: draft.maxVisitedIndex } : undefined,
  )
  const step = STEPS[nav.index]

  // useForm picks up new options on every render, so the resolver always validates the step on screen.
  const resolver: Resolver<RegistrationFormValues, unknown, RegistrationData> = zodResolver(
    getStepSchema(step.id),
  )

  const form = useForm<RegistrationFormValues, unknown, RegistrationData>({
    defaultValues: draft ? { ...EMPTY_REGISTRATION, ...draft.values } : EMPTY_REGISTRATION,
    resolver,
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  useDraftPersistence(form, nav)

  // Move focus to the new step's heading so keyboard and screen-reader users know where they are.
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Compares indexes rather than using a "first render" flag, which StrictMode's double effect run defeats.
  const previousIndexRef = useRef(nav.index)
  useEffect(() => {
    if (previousIndexRef.current === nav.index) return
    previousIndexRef.current = nav.index
    headingRef.current?.focus()
  }, [nav.index])

  /**
   * Validates only the current step. Uses trigger() rather than handleSubmit() so the form is
   * not marked as submitted: the next step's fields then validate on blur, not on every keystroke.
   * shouldTouch marks this step's fields as touched, so an error clears as soon as it is fixed.
   */
  async function isCurrentStepValid(): Promise<boolean> {
    return form.trigger(undefined, { shouldFocus: true, shouldTouch: true })
  }

  async function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (nav.isLast) return
    if (await isCurrentStepValid()) nav.next()
  }

  function handleBack() {
    form.clearErrors()
    nav.back()
  }

  async function handleSelectStep(target: number) {
    if (target < nav.index) {
      form.clearErrors()
      nav.goTo(target)
    } else if (await isCurrentStepValid()) {
      nav.goTo(target)
    }
  }

  function handleDismissRestoredNotice() {
    setShowRestoredNotice(false)
    // The focused Dismiss button disappears; keep keyboard and screen-reader users oriented.
    headingRef.current?.focus()
  }

  function handleStartOver() {
    if (!window.confirm(START_OVER_CONFIRMATION)) return
    clearDraft(getSessionStorage())
    form.reset(EMPTY_REGISTRATION)
    nav.reset()
    setShowRestoredNotice(false)
  }

  const StepComponent = step.Component

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="secondary" onClick={handleStartOver} className="px-3 py-1 text-sm">
          Start over
        </Button>
      </div>
      {showRestoredNotice && <RestoredNotice onDismiss={handleDismissRestoredNotice} />}
      <Stepper
        steps={STEPS}
        index={nav.index}
        maxVisitedIndex={nav.maxVisitedIndex}
        onSelect={handleSelectStep}
      />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={handleNext}
          className="space-y-6 rounded-card bg-white p-6 shadow-sm"
          aria-labelledby="step-heading"
        >
          <h2
            id="step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="flex flex-col text-xl font-semibold focus:outline-none"
          >
            <span className="text-sm font-normal text-muted">
              Step {nav.index + 1} of {STEPS.length}
              <span className="sr-only">:</span>
            </span>{' '}
            {step.title}
          </h2>
          <StepComponent />
          <div className="flex gap-3">
            {!nav.isFirst && (
              <Button variant="secondary" onClick={handleBack}>
                Back
              </Button>
            )}
            <Button type="submit" className="ml-auto">
              Next
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
