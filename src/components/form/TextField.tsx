import { useFormContext, type FieldPath } from 'react-hook-form'
import type { RegistrationFormValues } from '../../features/onboarding/schema'
import { FieldError } from './FieldError'
import { describedBy, hintClass, inputClass, labelClass } from './fieldStyles'

interface TextFieldProps {
  name: FieldPath<RegistrationFormValues>
  label: string
  type?: 'text' | 'email' | 'tel' | 'date'
  autoComplete?: string
  hint?: string
  max?: string
  textarea?: boolean
  maxLength?: number
}

export function TextField({
  name,
  label,
  type = 'text',
  autoComplete,
  hint,
  max,
  textarea = false,
  maxLength,
}: TextFieldProps) {
  const { register, getFieldState, formState } = useFormContext<RegistrationFormValues>()
  const { error } = getFieldState(name, formState)
  const errorId = `${name}-error`
  const hintId = `${name}-hint`
  const fieldProps = {
    id: name,
    className: inputClass(Boolean(error)),
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy(hint && hintId, error && errorId),
    maxLength,
    ...register(name),
  }

  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      {hint && (
        <p id={hintId} className={hintClass}>
          {hint}
        </p>
      )}
      {textarea ? (
        <textarea rows={4} {...fieldProps} />
      ) : (
        <input type={type} autoComplete={autoComplete} max={max} {...fieldProps} />
      )}
      <FieldError id={errorId} message={error?.message} />
    </div>
  )
}
