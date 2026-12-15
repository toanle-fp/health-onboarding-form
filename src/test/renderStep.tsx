import { zodResolver } from '@hookform/resolvers/zod'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { vi } from 'vitest'
import {
  EMPTY_REGISTRATION,
  getStepSchema,
  type RegistrationData,
  type RegistrationFormValues,
  type StepId,
} from '../features/onboarding/schema'

interface RenderStepOptions {
  step?: StepId
  defaultValues?: Partial<RegistrationFormValues>
}

/**
 * Renders a step component inside a form that validates with that step's schema, the same way
 * the wizard does: trigger() with focus and touch, so the form is never marked as submitted.
 */
export function renderStep(
  ui: ReactElement,
  { step = 'personal', defaultValues }: RenderStepOptions = {},
) {
  const onValid = vi.fn()

  function Harness() {
    const form = useForm<RegistrationFormValues, unknown, RegistrationData>({
      defaultValues: { ...EMPTY_REGISTRATION, ...defaultValues },
      resolver: zodResolver(getStepSchema(step)),
      mode: 'onTouched',
      reValidateMode: 'onChange',
    })
    return (
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={async (event) => {
            event.preventDefault()
            if (await form.trigger(undefined, { shouldFocus: true, shouldTouch: true })) {
              onValid(form.getValues())
            }
          }}
        >
          {ui}
          <button type="submit">Next</button>
        </form>
      </FormProvider>
    )
  }

  const user = userEvent.setup()
  return { user, onValid, ...render(<Harness />) }
}
