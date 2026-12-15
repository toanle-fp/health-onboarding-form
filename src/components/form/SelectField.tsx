import { useFormContext, type FieldPath } from 'react-hook-form'
import type { RegistrationFormValues } from '../../features/onboarding/schema'
import { FieldError } from './FieldError'
import { describedBy, inputClass, labelClass } from './fieldStyles'

interface SelectFieldProps {
  name: FieldPath<RegistrationFormValues>
  label: string
  options: readonly string[]
  placeholder: string
}

export function SelectField({ name, label, options, placeholder }: SelectFieldProps) {
  const { register, getFieldState, formState } = useFormContext<RegistrationFormValues>()
  const { error } = getFieldState(name, formState)
  const errorId = `${name}-error`

  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      <select
        id={name}
        className={inputClass(Boolean(error))}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(error && errorId)}
        {...register(name)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <FieldError id={errorId} message={error?.message} />
    </div>
  )
}
