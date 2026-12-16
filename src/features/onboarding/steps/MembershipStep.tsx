import clsx from 'clsx'
import { useRef, useState, type FocusEvent } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { FieldError } from '../../../components/form/FieldError'
import { describedBy } from '../../../components/form/fieldStyles'
import { findTier, formatPrice, MEMBERSHIP_TIERS, type MembershipTier } from '../../../data/catalog'
import type { RegistrationData, RegistrationFormValues } from '../schema'

type BillingPeriod = MembershipTier['billingPeriod']

const BILLING_OPTIONS: ReadonlyArray<{ value: BillingPeriod; label: string }> = [
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Annual' },
]

export function MembershipStep() {
  const { control, setValue } = useFormContext<RegistrationFormValues, unknown, RegistrationData>()
  // Controlled rather than register(): with register, leaving the group with nothing checked
  // writes null into the form (RHF reads an empty radio group as null).
  const { field, fieldState } = useController({ control, name: 'membershipTierId' })
  const selectedTierId = field.value
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>(
    () => findTier(selectedTierId)?.billingPeriod ?? 'month',
  )
  const { error } = fieldState
  const errorId = 'membershipTierId-error'
  const tiers = MEMBERSHIP_TIERS.filter((tier) => tier.billingPeriod === billingPeriod)

  // Moving between cards is not leaving the field; only validate once focus leaves the group.
  const groupRef = useRef<HTMLFieldSetElement>(null)
  function handleTierBlur(event: FocusEvent<HTMLInputElement>) {
    if (!groupRef.current?.contains(event.relatedTarget)) field.onBlur()
  }

  function handleBillingChange(period: BillingPeriod) {
    setBillingPeriod(period)
    // A membership from the other period is no longer on screen, so it must not stay selected.
    if (findTier(selectedTierId)?.billingPeriod !== period) {
      setValue('membershipTierId', '')
    }
  }

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="text-base font-medium text-ink">Billing</legend>
        <div className="mt-2 inline-flex rounded-lg border border-slate-300 bg-white p-1">
          {BILLING_OPTIONS.map((option) => (
            <label key={option.value} className="relative">
              <input
                type="radio"
                name="billing-period"
                value={option.value}
                checked={billingPeriod === option.value}
                onChange={() => handleBillingChange(option.value)}
                className="peer sr-only"
              />
              <span className="block cursor-pointer rounded-md px-4 py-1.5 text-sm font-medium text-muted peer-checked:bg-brand peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-1">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset ref={groupRef} aria-describedby={describedBy(error && errorId)}>
        <legend className="text-base font-medium text-ink">Membership</legend>
        <div className="mt-2 grid gap-4">
          {tiers.map((tier, index) => {
            const nameId = `tier-${tier.id}-name`
            const detailsId = `tier-${tier.id}-details`
            return (
              // A real radio inside a card label: arrow keys and screen readers work as usual.
              <label key={tier.id} className="relative block cursor-pointer">
                <input
                  // react-hook-form focuses the first card when nothing is chosen.
                  ref={index === 0 ? field.ref : undefined}
                  type="radio"
                  name={field.name}
                  value={tier.id}
                  checked={selectedTierId === tier.id}
                  onChange={() => field.onChange(tier.id)}
                  onBlur={handleTierBlur}
                  aria-labelledby={nameId}
                  // The error comes first, so it is read before the card details.
                  aria-describedby={describedBy(error && errorId, detailsId)}
                  className="peer sr-only"
                />
                <div
                  className={clsx(
                    'rounded-card border-2 bg-white p-4 transition-colors',
                    'peer-checked:border-brand peer-checked:bg-brand/5',
                    'peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2',
                    error ? 'border-danger' : 'border-slate-200',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span id={nameId} className="text-lg font-semibold text-ink">
                      {tier.name}
                    </span>
                    {tier.popular && (
                      <span className="shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-white">
                        Most popular
                      </span>
                    )}
                  </div>
                  <div id={detailsId}>
                    <p className="mt-1 text-xl font-bold text-ink">{formatPrice(tier)}</p>
                    <p className="text-sm text-muted">Access: {tier.accessHours}</p>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
                      {tier.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </label>
            )
          })}
        </div>
        <FieldError id={errorId} message={error?.message} />
      </fieldset>
    </div>
  )
}
