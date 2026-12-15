import { useRef, type FocusEvent } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'
import { CheckboxField } from '../../../components/form/CheckboxField'
import { FieldError } from '../../../components/form/FieldError'
import { describedBy } from '../../../components/form/fieldStyles'
import { TextField } from '../../../components/form/TextField'
import { HEALTH_CONDITIONS, NONE_CONDITION_ID } from '../../../data/catalog'
import {
  groupConditionsByCategory,
  needsMedicalClearance,
  toggleCondition,
} from '../../../domain/healthConditions'
import type { RegistrationData, RegistrationFormValues } from '../schema'

const NOTES_MAX_LENGTH = 500
const CONDITION_GROUPS = groupConditionsByCategory()
const NONE_CONDITION = HEALTH_CONDITIONS.find((condition) => condition.id === NONE_CONDITION_ID)

interface ConditionCheckboxProps {
  id: string
  label: string
  checked: boolean
  onToggle(id: string, checked: boolean): void
  errorId: string | undefined
  onBlur(event: FocusEvent<HTMLInputElement>): void
  inputRef?: (element: HTMLInputElement | null) => void
}

function ConditionCheckbox({
  id,
  label,
  checked,
  onToggle,
  errorId,
  onBlur,
  inputRef,
}: ConditionCheckboxProps) {
  const inputId = `condition-${id}`
  return (
    <div className="flex items-center gap-3">
      <input
        id={inputId}
        ref={inputRef}
        type="checkbox"
        checked={checked}
        onChange={(event) => onToggle(id, event.target.checked)}
        aria-invalid={Boolean(errorId)}
        aria-describedby={errorId}
        onBlur={onBlur}
        className="size-5 accent-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
      />
      <label htmlFor={inputId} className="text-base text-ink">
        {label}
      </label>
    </div>
  )
}

export function HealthStep() {
  const { control, setValue } = useFormContext<RegistrationFormValues, unknown, RegistrationData>()
  const { field, fieldState } = useController({ control, name: 'healthConditionIds' })
  const notes = useWatch({ control, name: 'healthNotes' })
  const selected = field.value
  const showClearance = needsMedicalClearance(selected)
  const errorId = 'healthConditionIds-error'
  // Every checkbox points at the group error, so it is read out whichever box has focus.
  const conditionErrorId = fieldState.error ? errorId : undefined

  // The group counts as visited only when focus leaves the whole list, not when it moves
  // from one checkbox to the next; otherwise the error appears while the user is still choosing.
  const groupRef = useRef<HTMLFieldSetElement>(null)
  function handleConditionBlur(event: FocusEvent<HTMLInputElement>) {
    if (!groupRef.current?.contains(event.relatedTarget)) field.onBlur()
  }

  function handleToggle(id: string, checked: boolean) {
    const next = toggleCondition(selected, id, checked)
    field.onChange(next)
    // The acknowledgement only makes sense while a condition needs clearance.
    if (!needsMedicalClearance(next)) setValue('medicalClearanceAcknowledged', false)
  }

  return (
    <div className="space-y-6">
      <fieldset
        className="space-y-4"
        aria-describedby={describedBy(conditionErrorId)}
        ref={groupRef}
      >
        <legend className="text-base font-medium text-ink">Do any of these apply to you?</legend>
        <p className="text-sm text-muted">
          Select all that apply. This helps our trainers keep you safe.
        </p>
        {/* Above the options, so it is in view next to the first checkbox, which gets focus. */}
        <FieldError id={errorId} message={fieldState.error?.message} />
        {CONDITION_GROUPS.map((group, groupIndex) => (
          <fieldset key={group.category} className="space-y-2">
            <legend className="text-sm font-semibold text-muted">{group.label}</legend>
            {group.conditions.map((condition, conditionIndex) => (
              <ConditionCheckbox
                key={condition.id}
                id={condition.id}
                label={condition.name}
                checked={selected.includes(condition.id)}
                onToggle={handleToggle}
                errorId={conditionErrorId}
                onBlur={handleConditionBlur}
                // react-hook-form focuses this element when the group has an error.
                inputRef={groupIndex === 0 && conditionIndex === 0 ? field.ref : undefined}
              />
            ))}
          </fieldset>
        ))}
        {NONE_CONDITION && (
          <div className="border-t border-slate-200 pt-4">
            <ConditionCheckbox
              id={NONE_CONDITION.id}
              label={NONE_CONDITION.name}
              checked={selected.includes(NONE_CONDITION.id)}
              onToggle={handleToggle}
              errorId={conditionErrorId}
              onBlur={handleConditionBlur}
            />
          </div>
        )}
      </fieldset>

      {showClearance && (
        <div role="note" className="space-y-3 rounded-card border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm text-ink">
            Some of the conditions you selected need a medical clearance from your doctor before you
            start training.
          </p>
          <CheckboxField
            name="medicalClearanceAcknowledged"
            label="I will provide a medical clearance before my first session"
          />
        </div>
      )}

      <div>
        <TextField
          name="healthNotes"
          label="Anything else we should know? (optional)"
          textarea
          maxLength={NOTES_MAX_LENGTH}
        />
        <p className="mt-1 text-right text-sm text-muted">
          {notes.length} / {NOTES_MAX_LENGTH}
        </p>
      </div>
    </div>
  )
}
