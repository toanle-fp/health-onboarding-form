import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registrationSchema } from '../features/onboarding/schema'
import { validRegistration } from '../test/fixtures'
import { RegistrationError, submitRegistration } from './registration'

const data = (overrides: Partial<typeof validRegistration> = {}) =>
  registrationSchema.parse({ ...validRegistration, ...overrides })

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('submitRegistration', () => {
  it('resolves with a reference number after a simulated network delay', async () => {
    let settled = false
    const pending = submitRegistration(data()).finally(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(799)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(701)
    const result = await pending
    expect(result.referenceId).toMatch(/^FP-[A-Z0-9]{8}$/)
    expect(result.requiresMedicalClearance).toBe(false)
  })

  it('flags registrations that need a medical clearance', async () => {
    const pending = submitRegistration(
      data({ healthConditionIds: ['pregnancy'], medicalClearanceAcknowledged: true }),
    )
    await vi.advanceTimersByTimeAsync(1500)
    expect((await pending).requiresMedicalClearance).toBe(true)
  })

  it('fails for an email ending in @fail.test, to simulate a server error', async () => {
    const pending = submitRegistration(data({ email: 'x@fail.test' }))
    const assertion = expect(pending).rejects.toThrow(
      new RegistrationError("We couldn't complete your registration. Please try again."),
    )
    await vi.advanceTimersByTimeAsync(1500)
    await assertion
    await expect(pending).rejects.toBeInstanceOf(RegistrationError)
  })
})
