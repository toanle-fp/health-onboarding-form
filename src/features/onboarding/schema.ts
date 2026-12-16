import { z } from 'zod'
import { findTier, HEALTH_CONDITIONS, NONE_CONDITION_ID } from '../../data/catalog'
import { getAge, MAX_MEMBER_AGE, MIN_MEMBER_AGE } from '../../domain/age'
import { needsMedicalClearance } from '../../domain/healthConditions'
import { isValidPersonName } from '../../domain/name'
import { isSamePhone, isValidAuPhone, normalizeAuPhone } from '../../domain/phone'

export const STEP_IDS = ['personal', 'emergency', 'health', 'membership', 'review'] as const
export type StepId = (typeof STEP_IDS)[number]

export const RELATIONSHIPS = ['Parent', 'Partner', 'Sibling', 'Friend', 'Other'] as const
export type Relationship = (typeof RELATIONSHIPS)[number]

function isRelationship(value: string): value is Relationship {
  return (RELATIONSHIPS as readonly string[]).includes(value)
}

const KNOWN_CONDITION_IDS = new Set(HEALTH_CONDITIONS.map((condition) => condition.id))

const LETTERS_ONLY = 'Use letters only. Spaces, hyphens, apostrophes and full stops are fine.'

// Checks run in order and the form shows only the first failing message for a field.
function personName(emptyMessage: string, maxLength: number, tooLongMessage: string) {
  return z
    .string()
    .trim()
    .min(1, emptyMessage)
    .max(maxLength, tooLongMessage)
    .refine(isValidPersonName, LETTERS_ONLY)
}

const auPhone = z
  .string()
  .refine(isValidAuPhone, 'Enter a valid Australian phone number')
  .transform(normalizeAuPhone)

const dateOfBirth = z.string().superRefine((value, ctx) => {
  const age = getAge(value, new Date())
  if (age === null || age < 0 || age > MAX_MEMBER_AGE) {
    ctx.addIssue({ code: 'custom', message: 'Enter a valid date of birth' })
  } else if (age < MIN_MEMBER_AGE) {
    ctx.addIssue({ code: 'custom', message: `You must be at least ${MIN_MEMBER_AGE} to join` })
  }
})

const personalShape = {
  firstName: personName('Enter your first name', 50, 'First name must be 50 characters or fewer'),
  lastName: personName('Enter your last name', 50, 'Last name must be 50 characters or fewer'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  phone: auPhone,
  dateOfBirth,
}

const emergencyShape = {
  emergencyContact: z.object({
    name: personName(
      "Enter your emergency contact's name",
      100,
      'Name must be 100 characters or fewer',
    ),
    // A refine (not z.enum) so an empty choice does not abort the object-level
    // refinements: the same-phone error can show alongside it.
    relationship: z
      .string()
      .refine(isRelationship, 'Choose a relationship')
      .transform((value) => value as Relationship),
    phone: auPhone,
  }),
}

const healthShape = {
  // The UI enforces these too; the schema repeats them so it can serve as the API contract
  // and so a stale draft from an older condition list cannot be submitted.
  healthConditionIds: z
    .array(z.string())
    .min(1, 'Select at least one option, or "None of the above"')
    .refine((ids) => ids.every((id) => KNOWN_CONDITION_IDS.has(id)), 'Select options from the list')
    .refine(
      (ids) => !ids.includes(NONE_CONDITION_ID) || ids.length === 1,
      '"None of the above" cannot be combined with other conditions',
    ),
  medicalClearanceAcknowledged: z.boolean(),
  healthNotes: z.string().max(500, 'Keep notes under 500 characters'),
}

const membershipShape = {
  membershipTierId: z.string().refine((id) => findTier(id) !== undefined, 'Choose a membership'),
}

const reviewShape = {
  termsAccepted: z
    .boolean()
    .refine((accepted) => accepted, 'You must accept the terms to continue'),
}

// zod refuses to .extend() a refined object, so cross-field rules live in plain functions
// that each step schema (and the full schema) attaches with .superRefine().
function refineEmergencyPhone(
  values: { phone: string; emergencyContact: { phone: string } },
  ctx: z.RefinementCtx,
) {
  if (isSamePhone(values.phone, values.emergencyContact.phone)) {
    ctx.addIssue({
      code: 'custom',
      path: ['emergencyContact', 'phone'],
      message: 'Use a different number from your own',
    })
  }
}

function refineMedicalClearance(
  values: { healthConditionIds: string[]; medicalClearanceAcknowledged: boolean },
  ctx: z.RefinementCtx,
) {
  if (needsMedicalClearance(values.healthConditionIds) && !values.medicalClearanceAcknowledged) {
    ctx.addIssue({
      code: 'custom',
      path: ['medicalClearanceAcknowledged'],
      message: 'Please confirm you will provide a medical clearance',
    })
  }
}

export const registrationSchema = z
  .object({
    ...personalShape,
    ...emergencyShape,
    ...healthShape,
    ...membershipShape,
    ...reviewShape,
  })
  .superRefine((values, ctx) => {
    refineEmergencyPhone(values, ctx)
    refineMedicalClearance(values, ctx)
  })

export type RegistrationFormValues = z.input<typeof registrationSchema>
export type RegistrationData = z.output<typeof registrationSchema>
/** The account details the wizard can start step 1 from. */
export type RegistrationPrefill = Pick<RegistrationFormValues, 'firstName' | 'lastName' | 'email'>

const STEP_SCHEMAS = {
  personal: z.object(personalShape),
  // The member's own phone is only compared here, so it is read raw, not re-validated.
  emergency: z.object({ phone: z.string(), ...emergencyShape }).superRefine(refineEmergencyPhone),
  health: z.object(healthShape).superRefine(refineMedicalClearance),
  membership: z.object(membershipShape),
  review: registrationSchema,
} satisfies Record<StepId, z.ZodType>

/**
 * The wizard validates only the current step. The cast keeps react-hook-form's generics
 * (input RegistrationFormValues, output RegistrationData); a step schema really outputs only
 * its own fields, but the wizard reads the parsed output only on the final (review) step,
 * where the schema is the full registrationSchema.
 */
export function getStepSchema(step: StepId): z.ZodType<RegistrationData, RegistrationFormValues> {
  return STEP_SCHEMAS[step] as unknown as z.ZodType<RegistrationData, RegistrationFormValues>
}

export const EMPTY_REGISTRATION: RegistrationFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  emergencyContact: { name: '', relationship: '', phone: '' },
  healthConditionIds: [],
  medicalClearanceAcknowledged: false,
  healthNotes: '',
  membershipTierId: '',
  termsAccepted: false,
}
