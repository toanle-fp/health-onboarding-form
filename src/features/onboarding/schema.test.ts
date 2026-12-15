import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { z } from 'zod'
import { validRegistration } from '../../test/fixtures'
import { EMPTY_REGISTRATION, getStepSchema, registrationSchema } from './schema'

const LETTERS_ONLY = 'Use letters only. Spaces, hyphens, apostrophes and full stops are fine.'

function firstIssue(result: z.ZodSafeParseResult<unknown>, path: string): string | undefined {
  return result.error?.issues.find((issue) => issue.path.join('.') === path)?.message
}

function parse(overrides: Partial<typeof validRegistration>) {
  return registrationSchema.safeParse({ ...validRegistration, ...overrides })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 15, 9, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('registrationSchema', () => {
  it('accepts a complete, valid registration', () => {
    expect(registrationSchema.safeParse(validRegistration).success).toBe(true)
  })

  describe('names', () => {
    it('asks for a first name when it is empty', () => {
      expect(firstIssue(parse({ firstName: '' }), 'firstName')).toBe('Enter your first name')
      expect(firstIssue(parse({ lastName: '   ' }), 'lastName')).toBe('Enter your last name')
    })

    it('limits first and last names to 50 characters', () => {
      expect(firstIssue(parse({ firstName: 'a'.repeat(51) }), 'firstName')).toBe(
        'First name must be 50 characters or fewer',
      )
      expect(firstIssue(parse({ lastName: 'a'.repeat(51) }), 'lastName')).toBe(
        'Last name must be 50 characters or fewer',
      )
    })

    it.each(['123', '!!!', 'J@ne'])('rejects %j as a name', (name) => {
      expect(firstIssue(parse({ firstName: name }), 'firstName')).toBe(LETTERS_ONLY)
      expect(firstIssue(parse({ lastName: name }), 'lastName')).toBe(LETTERS_ONLY)
      const result = parse({
        emergencyContact: { ...validRegistration.emergencyContact, name },
      })
      expect(firstIssue(result, 'emergencyContact.name')).toBe(LETTERS_ONLY)
    })

    it.each(['Nguyễn', "O'Brien", 'Mary-Jane'])('accepts %j as a name', (name) => {
      expect(parse({ firstName: name, lastName: name }).success).toBe(true)
    })

    it('asks for the emergency contact name and limits it to 100 characters', () => {
      const empty = parse({ emergencyContact: { ...validRegistration.emergencyContact, name: '' } })
      expect(firstIssue(empty, 'emergencyContact.name')).toBe("Enter your emergency contact's name")
      const long = parse({
        emergencyContact: { ...validRegistration.emergencyContact, name: 'a'.repeat(101) },
      })
      expect(firstIssue(long, 'emergencyContact.name')).toBe('Name must be 100 characters or fewer')
    })
  })

  describe('contact details', () => {
    it('rejects an invalid email address', () => {
      expect(firstIssue(parse({ email: 'jane@' }), 'email')).toBe('Enter a valid email address')
    })

    it('rejects an invalid phone number', () => {
      expect(firstIssue(parse({ phone: '12345' }), 'phone')).toBe(
        'Enter a valid Australian phone number',
      )
    })

    it('requires a relationship', () => {
      const result = parse({
        emergencyContact: { ...validRegistration.emergencyContact, relationship: '' },
      })
      expect(firstIssue(result, 'emergencyContact.relationship')).toBe('Choose a relationship')
    })

    it('rejects an emergency number that is the member’s own number in another format', () => {
      const result = parse({
        phone: '0412345678',
        emergencyContact: { ...validRegistration.emergencyContact, phone: '+61 412 345 678' },
      })
      expect(firstIssue(result, 'emergencyContact.phone')).toBe(
        'Use a different number from your own',
      )
    })

    it('trims and normalises names, email and phone numbers in the output', () => {
      const result = parse({
        firstName: '  Jane ',
        email: '  Jane@Example.COM ',
        phone: '+61 412 345 678',
        emergencyContact: { ...validRegistration.emergencyContact, phone: '(02) 9876-5432' },
      })
      expect(result.success).toBe(true)
      expect(result.data).toMatchObject({
        firstName: 'Jane',
        email: 'jane@example.com',
        phone: '0412345678',
        emergencyContact: { phone: '0298765432' },
      })
    })
  })

  describe('date of birth', () => {
    it('accepts someone turning 16 today', () => {
      expect(parse({ dateOfBirth: '2010-12-15' }).success).toBe(true)
    })

    it('rejects someone who turns 16 tomorrow', () => {
      expect(firstIssue(parse({ dateOfBirth: '2010-12-16' }), 'dateOfBirth')).toBe(
        'You must be at least 16 to join',
      )
    })

    it('rejects a future date, a missing date and an impossible age', () => {
      for (const dateOfBirth of ['2027-01-01', '', '1900-01-01']) {
        expect(firstIssue(parse({ dateOfBirth }), 'dateOfBirth')).toBe(
          'Enter a valid date of birth',
        )
      }
    })
  })

  describe('health', () => {
    it('requires at least one option', () => {
      expect(firstIssue(parse({ healthConditionIds: [] }), 'healthConditionIds')).toBe(
        'Select at least one option, or "None of the above"',
      )
    })

    it('requires the clearance acknowledgement when a condition needs clearance', () => {
      const result = parse({
        healthConditionIds: ['heart-disease'],
        medicalClearanceAcknowledged: false,
      })
      expect(firstIssue(result, 'medicalClearanceAcknowledged')).toBe(
        'Please confirm you will provide a medical clearance',
      )
    })

    it('does not require the acknowledgement for conditions without clearance', () => {
      const result = parse({ healthConditionIds: ['asthma'], medicalClearanceAcknowledged: false })
      expect(result.success).toBe(true)
    })

    it('rejects condition ids that are not in the list', () => {
      expect(
        firstIssue(parse({ healthConditionIds: ['not-a-condition'] }), 'healthConditionIds'),
      ).toBe('Select options from the list')
    })

    it('rejects "None of the above" combined with a condition', () => {
      expect(
        firstIssue(parse({ healthConditionIds: ['none', 'asthma'] }), 'healthConditionIds'),
      ).toBe('"None of the above" cannot be combined with other conditions')
    })

    it('limits notes to 500 characters', () => {
      expect(firstIssue(parse({ healthNotes: 'a'.repeat(501) }), 'healthNotes')).toBe(
        'Keep notes under 500 characters',
      )
      expect(parse({ healthNotes: 'a'.repeat(500) }).success).toBe(true)
    })
  })

  it('requires a membership that exists', () => {
    expect(firstIssue(parse({ membershipTierId: 'gold' }), 'membershipTierId')).toBe(
      'Choose a membership',
    )
    expect(firstIssue(parse({ membershipTierId: '' }), 'membershipTierId')).toBe(
      'Choose a membership',
    )
  })

  it('requires the terms to be accepted', () => {
    expect(firstIssue(parse({ termsAccepted: false }), 'termsAccepted')).toBe(
      'You must accept the terms to continue',
    )
  })
})

describe('getStepSchema', () => {
  it('validates the personal step without looking at later steps', () => {
    const values = {
      ...EMPTY_REGISTRATION,
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '0412345678',
      dateOfBirth: '1996-05-20',
    }
    expect(getStepSchema('personal').safeParse(values).success).toBe(true)
  })

  it('validates the emergency step without looking at later steps', () => {
    const values = {
      ...EMPTY_REGISTRATION,
      phone: '0412345678',
      emergencyContact: { name: 'Sam', relationship: 'Friend', phone: '0298765432' },
    }
    expect(getStepSchema('emergency').safeParse(values).success).toBe(true)
  })

  it('checks the emergency number against the member’s number on the emergency step', () => {
    const values = {
      ...EMPTY_REGISTRATION,
      phone: '0412345678',
      emergencyContact: { name: 'Sam', relationship: 'Friend', phone: '0412 345 678' },
    }
    const result = getStepSchema('emergency').safeParse(values)
    expect(firstIssue(result, 'emergencyContact.phone')).toBe(
      'Use a different number from your own',
    )
  })

  it('shows the relationship and same-phone errors together', () => {
    const values = {
      ...EMPTY_REGISTRATION,
      phone: '0412345678',
      emergencyContact: { name: 'Sam', relationship: '', phone: '0412 345 678' },
    }
    const result = getStepSchema('emergency').safeParse(values)
    expect(firstIssue(result, 'emergencyContact.relationship')).toBe('Choose a relationship')
    expect(firstIssue(result, 'emergencyContact.phone')).toBe(
      'Use a different number from your own',
    )
  })

  it('requires the clearance acknowledgement on the health step', () => {
    const values = { ...EMPTY_REGISTRATION, healthConditionIds: ['pregnancy'] }
    const result = getStepSchema('health').safeParse(values)
    expect(firstIssue(result, 'medicalClearanceAcknowledged')).toBe(
      'Please confirm you will provide a medical clearance',
    )
  })

  it('validates the health and membership steps on their own', () => {
    const health = { ...EMPTY_REGISTRATION, healthConditionIds: ['none'] }
    expect(getStepSchema('health').safeParse(health).success).toBe(true)
    const membership = { ...EMPTY_REGISTRATION, membershipTierId: 'basic-annual' }
    expect(getStepSchema('membership').safeParse(membership).success).toBe(true)
  })

  it('validates everything on the review step', () => {
    expect(getStepSchema('review').safeParse(EMPTY_REGISTRATION).success).toBe(false)
    expect(getStepSchema('review').safeParse(validRegistration).success).toBe(true)
  })
})
