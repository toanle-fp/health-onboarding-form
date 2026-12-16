import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import {
  FormProvider,
  get,
  useForm,
  type FieldErrors,
  type FieldPath,
  type Resolver,
} from 'react-hook-form'
import {
  REGISTRATION_FAILED_MESSAGE,
  RegistrationError,
  submitRegistration,
  type RegistrationResult,
} from '../../api/registration'
import { FormAlert } from '../../components/form/FormAlert'
import { Button } from '../../components/ui/Button'
import { reportError } from '../../lib/reportError'
import { clearDraft, getSessionStorage, loadDraft } from './draftStorage'
import { RestoredNotice } from './RestoredNotice'
import {
  EMPTY_REGISTRATION,
  getStepSchema,
  type RegistrationData,
  type RegistrationFormValues,
  type RegistrationPrefill,
  type StepId,
} from './schema'
import { Stepper } from './Stepper'
import { STEPS } from './steps'
import { SuccessScreen } from './SuccessScreen'
import { useDraftPersistence } from './useDraftPersistence'
import { useWizardNavigation } from './useWizardNavigation'

const START_OVER_CONFIRMATION = 'Clear everything you have entered and start again?'

interface Registration {
  result: RegistrationResult
  firstName: string
}

/** The first step (in wizard order) with an error, and that step's first field with an error. */
function findFirstError(errors: FieldErrors<RegistrationFormValues>) {
  for (const [index, step] of STEPS.entries()) {
    const field = step.fields.find((name) => get(errors, name) !== undefined)
    if (field) return { index, field }
  }
  return null
}

interface OnboardingWizardProps {
  /** Account details to start from. Ignored when a draft is restored, which already has them. */
  prefill?: RegistrationPrefill
  /** Tells the page when a registration is being sent, so it can freeze its own controls. */
  onSubmittingChange?(submitting: boolean): void
}

export function OnboardingWizard({ prefill, onSubmittingChange }: OnboardingWizardProps = {}) {
  // What an untouched form holds: never saved as a draft, and what Start over goes back to.
  const [pristine] = useState<RegistrationFormValues>(() => ({ ...EMPTY_REGISTRATION, ...prefill }))
  // Read once, before the form is created, so a refresh lands on the same step with the same values.
  const [draft] = useState(() => loadDraft(getSessionStorage()))
  const [showRestoredNotice, setShowRestoredNotice] = useState(draft !== null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  // The alert's key: each failure mounts a new alert, which takes focus even when the message
  // is the same as last time.
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [registration, setRegistration] = useState<Registration | null>(null)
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
    defaultValues: draft ? { ...EMPTY_REGISTRATION, ...draft.values } : pristine,
    resolver,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    // The final submit can fail on a field of another step, which is not on screen yet;
    // handleFinalInvalid opens that step and focuses the field itself.
    shouldFocusError: false,
  })
  const { isSubmitting } = form.formState

  useEffect(() => {
    onSubmittingChange?.(isSubmitting)
  }, [isSubmitting, onSubmittingChange])
  // If the wizard goes away mid-submit (e.g. a crash), the page must not stay frozen.
  useEffect(() => () => onSubmittingChange?.(false), [onSubmittingChange])

  const { discard } = useDraftPersistence(form, nav, pristine)

  // Move focus to the new step's heading so keyboard and screen-reader users know where they are,
  // or to the field with the error when the final submit sent the member back to fix it.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const pendingFocusRef = useRef<FieldPath<RegistrationFormValues> | null>(null)
  // Compares indexes rather than using a "first render" flag, which StrictMode's double effect run defeats.
  const previousIndexRef = useRef(nav.index)
  useEffect(() => {
    if (previousIndexRef.current === nav.index) return
    previousIndexRef.current = nav.index
    const field = pendingFocusRef.current
    pendingFocusRef.current = null
    if (field) form.setFocus(field)
    else headingRef.current?.focus()
  }, [nav.index, form])

  // isSubmitting only disables the button after a re-render; this blocks a second submit
  // that arrives before then (a double click, or Enter pressed straight after a click).
  const submittingRef = useRef(false)
  const advancingRef = useRef(false)

  /**
   * Validates only the current step. Uses trigger() rather than handleSubmit() so the form is
   * not marked as submitted: the next step's fields then validate on blur, not on every keystroke.
   * shouldTouch marks this step's fields as touched, so an error clears as soon as it is fixed.
   */
  async function isCurrentStepValid(): Promise<boolean> {
    return form.trigger(undefined, { shouldFocus: true, shouldTouch: true })
  }

  async function handleRegister(data: RegistrationData) {
    setSubmitError(null)
    try {
      const result = await submitRegistration(data)
      // Before the success screen renders, so no later save can write the data back.
      discard()
      setRegistration({ result, firstName: data.firstName })
    } catch (error) {
      if (error instanceof RegistrationError) {
        setSubmitError(error.message)
      } else {
        // Unexpected: report it (never with the form data, which includes health information).
        reportError(error)
        setSubmitError(REGISTRATION_FAILED_MESSAGE)
      }
      setFailedAttempts((count) => count + 1)
    }
  }

  /** The full schema failed: open the first step with an error, with the error showing. */
  function handleFinalInvalid(errors: FieldErrors<RegistrationFormValues>) {
    const firstError = findFirstError(errors)
    if (!firstError) return
    if (firstError.index === nav.index) {
      form.setFocus(firstError.field)
      return
    }
    pendingFocusRef.current = firstError.field
    nav.goTo(firstError.index)
  }

  // The second click of a double-click would press Next again on the step that just opened
  // and show all of its errors at once. Keyboard presses (detail 0) are not affected.
  function handleSubmitButtonClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail > 1) event.preventDefault()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!nav.isLast) {
      // A second Next before the first has validated would move two steps and skip one.
      if (advancingRef.current) return
      advancingRef.current = true
      try {
        if (await isCurrentStepValid()) nav.next()
      } finally {
        advancingRef.current = false
      }
      return
    }
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      await form.handleSubmit(handleRegister, handleFinalInvalid)()
    } finally {
      submittingRef.current = false
    }
  }

  function handleBack() {
    form.clearErrors()
    setSubmitError(null)
    nav.back()
  }

  async function handleSelectStep(target: number) {
    if (target < nav.index) {
      form.clearErrors()
      setSubmitError(null)
      nav.goTo(target)
    } else if (await isCurrentStepValid()) {
      nav.goTo(target)
    }
  }

  function handleEdit(stepId: StepId) {
    const target = STEPS.findIndex((candidate) => candidate.id === stepId)
    if (target >= 0) void handleSelectStep(target)
  }

  function handleDismissRestoredNotice() {
    setShowRestoredNotice(false)
    // The focused Dismiss button disappears; keep keyboard and screen-reader users oriented.
    headingRef.current?.focus()
  }

  function handleStartOver() {
    if (!window.confirm(START_OVER_CONFIRMATION)) return
    clearDraft(getSessionStorage())
    form.reset(pristine)
    nav.reset()
    setShowRestoredNotice(false)
    setSubmitError(null)
  }

  if (registration) {
    return <SuccessScreen result={registration.result} firstName={registration.firstName} />
  }

  const StepComponent = step.Component

  return (
    <div className="space-y-6">
      {showRestoredNotice && <RestoredNotice onDismiss={handleDismissRestoredNotice} />}
      <Stepper
        steps={STEPS}
        index={nav.index}
        maxVisitedIndex={nav.maxVisitedIndex}
        onSelect={handleSelectStep}
        disabled={isSubmitting}
      />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={handleSubmit}
          className="space-y-6 rounded-card bg-white p-6 shadow-sm"
          aria-labelledby="step-heading"
        >
          <div className="flex items-start justify-between gap-4">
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
            <Button
              variant="secondary"
              onClick={handleStartOver}
              disabled={isSubmitting}
              className="shrink-0 px-3 py-1 text-sm"
            >
              Start over
            </Button>
          </div>
          <StepComponent onEdit={handleEdit} />
          {submitError && <FormAlert key={failedAttempts}>{submitError}</FormAlert>}
          <div className="flex gap-3">
            {!nav.isFirst && (
              <Button variant="secondary" onClick={handleBack} disabled={isSubmitting}>
                Back
              </Button>
            )}
            <Button
              type="submit"
              className="ml-auto"
              disabled={isSubmitting}
              onClick={handleSubmitButtonClick}
            >
              {!nav.isLast ? 'Next' : isSubmitting ? 'Submitting…' : 'Submit registration'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
