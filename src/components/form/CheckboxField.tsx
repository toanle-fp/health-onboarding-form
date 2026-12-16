import type { ReactNode } from 'react'
import { useFormContext, type FieldPath } from 'react-hook-form'
import type { RegistrationFormValues } from '../../features/onboarding/schema'
import { FieldError } from './FieldError'
import { describedBy } from './fieldStyles'

interface CheckboxFieldProps {
  name: FieldPath<RegistrationFormValues>
  label: ReactNode
  disabled?: boolean
}

export function CheckboxField({ name, label, disabled }: CheckboxFieldProps) {
  const { register, getFieldState, formState } = useFormContext<RegistrationFormValues>()
  const { error } = getFieldState(name, formState)
  const errorId = `${name}-error`

  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={name}
          type="checkbox"
          className="mt-1 size-5 rounded border-slate-300 accent-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(error && errorId)}
          {...register(name)}
          // Native attribute only: register(name, { disabled }) would drop the value.
          disabled={disabled}
        />
        <label htmlFor={name} className="text-base text-ink">
          {label}
        </label>
      </div>
      <FieldError id={errorId} message={error?.message} />
    </div>
  )
}
