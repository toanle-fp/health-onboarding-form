import type { ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
import { CheckboxField } from '../../../components/form/CheckboxField'
import { Button } from '../../../components/ui/Button'
import { findTier, formatPrice, HEALTH_CONDITIONS } from '../../../data/catalog'
import { formatIsoDate } from '../../../domain/age'
import { needsMedicalClearance } from '../../../domain/healthConditions'
import type { RegistrationData, RegistrationFormValues, StepId } from '../schema'
import { STEP_TITLES } from '../stepTitles'

interface ReviewStepProps {
  onEdit(step: StepId): void
}

interface ReviewSectionProps {
  step: StepId
  onEdit(step: StepId): void
  disabled: boolean
  children: ReactNode
}

function ReviewSection({ step, onEdit, disabled, children }: ReviewSectionProps) {
  const headingId = `review-${step}`
  const title = STEP_TITLES[step]
  return (
    <section aria-labelledby={headingId} className="space-y-3 border-b border-slate-200 pb-4">
      <div className="flex items-center justify-between gap-3">
        <h3 id={headingId} className="text-base font-semibold text-ink">
          {title}
        </h3>
        <Button
          variant="secondary"
          onClick={() => onEdit(step)}
          disabled={disabled}
          className="px-3 py-1 text-sm"
        >
          Edit <span className="sr-only">{title}</span>
        </Button>
      </div>
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_1fr]">{children}</dl>
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-base break-words text-ink">{children}</dd>
    </>
  )
}

// A step can be left incomplete (e.g. switching billing period clears the tier); the final
// submit still catches it, but Review should not look complete when it is not.
const NOT_SELECTED = 'Not selected'

const conditionName = (id: string) =>
  HEALTH_CONDITIONS.find((condition) => condition.id === id)?.name ?? id

export function ReviewStep({ onEdit }: ReviewStepProps) {
  const { getValues, formState } = useFormContext<
    RegistrationFormValues,
    unknown,
    RegistrationData
  >()
  // Nothing may change while the registration is being sent.
  const { isSubmitting } = formState
  // Nothing on this step changes these values, so one read per render is enough.
  const values = getValues()
  const tier = findTier(values.membershipTierId)

  return (
    <div className="space-y-6">
      <p className="text-muted">Check your details before you submit.</p>

      <ReviewSection step="personal" onEdit={onEdit} disabled={isSubmitting}>
        <Row label="First name">{values.firstName}</Row>
        <Row label="Last name">{values.lastName}</Row>
        <Row label="Email">{values.email}</Row>
        <Row label="Phone">{values.phone}</Row>
        <Row label="Date of birth">{formatIsoDate(values.dateOfBirth)}</Row>
      </ReviewSection>

      <ReviewSection step="emergency" onEdit={onEdit} disabled={isSubmitting}>
        <Row label="Name">{values.emergencyContact.name}</Row>
        <Row label="Relationship">{values.emergencyContact.relationship || NOT_SELECTED}</Row>
        <Row label="Phone">{values.emergencyContact.phone}</Row>
      </ReviewSection>

      <ReviewSection step="health" onEdit={onEdit} disabled={isSubmitting}>
        <Row label="Conditions">
          {values.healthConditionIds.length === 0 ? (
            NOT_SELECTED
          ) : (
            <ul>
              {values.healthConditionIds.map((id) => (
                <li key={id}>{conditionName(id)}</li>
              ))}
            </ul>
          )}
        </Row>
        {needsMedicalClearance(values.healthConditionIds) && (
          <Row label="Medical clearance">Will provide before the first session</Row>
        )}
        <Row label="Notes">{values.healthNotes.trim() || 'None'}</Row>
      </ReviewSection>

      <ReviewSection step="membership" onEdit={onEdit} disabled={isSubmitting}>
        <Row label="Membership">{tier?.name ?? NOT_SELECTED}</Row>
        <Row label="Price">{tier ? formatPrice(tier) : '—'}</Row>
      </ReviewSection>

      <CheckboxField
        name="termsAccepted"
        label="I agree to the membership terms and conditions"
        disabled={isSubmitting}
      />
    </div>
  )
}
