import { needsMedicalClearance } from '../domain/healthConditions'
import type { RegistrationData } from '../features/onboarding/schema'

export interface RegistrationResult {
  referenceId: string
  requiresMedicalClearance: boolean
}

export class RegistrationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RegistrationError'
  }
}

const MIN_DELAY_MS = 800
const MAX_DELAY_MS = 1500
const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Emails on this domain make the mock fail, so the error path can be tried in the browser. */
const FAILING_EMAIL_SUFFIX = '@fail.test'

export const REGISTRATION_FAILED_MESSAGE =
  "We couldn't complete your registration. Please try again."

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function createReferenceId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  const code = Array.from(bytes, (byte) => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length])
  return `FP-${code.join('')}`
}

/**
 * Mock of the registration endpoint. A real implementation would POST the data over HTTPS and
 * the server would validate it again with the same zod schema.
 */
export async function submitRegistration(data: RegistrationData): Promise<RegistrationResult> {
  await wait(MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS))

  if (data.email.endsWith(FAILING_EMAIL_SUFFIX)) {
    throw new RegistrationError(REGISTRATION_FAILED_MESSAGE)
  }

  return {
    referenceId: createReferenceId(),
    requiresMedicalClearance: needsMedicalClearance(data.healthConditionIds),
  }
}
