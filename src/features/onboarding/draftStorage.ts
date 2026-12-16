import { z } from 'zod'
import { STEP_IDS, type RegistrationFormValues } from './schema'

export const DRAFT_KEY = 'onboarding-draft:v1'

type DraftValues = Omit<RegistrationFormValues, 'termsAccepted'>

const stepIndex = z
  .number()
  .int()
  .min(0)
  .max(STEP_IDS.length - 1)

// Shape only, not the field rules: a half-finished step must still load.
// Unknown keys (such as termsAccepted) are stripped, so consent is never persisted.
const draftValuesSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  phone: z.string(),
  dateOfBirth: z.string(),
  emergencyContact: z.object({ name: z.string(), relationship: z.string(), phone: z.string() }),
  healthConditionIds: z.array(z.string()),
  medicalClearanceAcknowledged: z.boolean(),
  healthNotes: z.string(),
  membershipTierId: z.string(),
}) satisfies z.ZodType<DraftValues>

const draftSchema = z
  .object({
    version: z.literal(1),
    stepIndex,
    maxVisitedIndex: stepIndex,
    values: draftValuesSchema,
  })
  .refine((draft) => draft.stepIndex <= draft.maxVisitedIndex)

export type Draft = z.infer<typeof draftSchema>

/** sessionStorage, or null when the browser blocks it (e.g. some private modes). */
export function getSessionStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function loadDraft(storage: Storage | null): Draft | null {
  if (!storage) return null
  let raw: string | null
  try {
    raw = storage.getItem(DRAFT_KEY)
  } catch {
    return null
  }
  if (raw === null) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    clearDraft(storage)
    return null
  }
  const result = draftSchema.safeParse(parsed)
  if (!result.success) {
    clearDraft(storage)
    return null
  }
  return result.data
}

/** Best effort: a full or blocked storage must never break the form. */
export function saveDraft(storage: Storage | null, draft: Draft): void {
  if (!storage) return
  try {
    storage.setItem(DRAFT_KEY, JSON.stringify(draftSchema.parse(draft)))
  } catch {
    // Quota exceeded, storage disabled or an unexpected shape: keep the form working without a draft.
  }
}

export function clearDraft(storage: Storage | null): void {
  try {
    storage?.removeItem(DRAFT_KEY)
  } catch {
    // Nothing to do if storage is blocked.
  }
}
