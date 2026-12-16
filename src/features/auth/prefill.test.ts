import { describe, expect, it } from 'vitest'
import { toPrefill } from './prefill'

const base = { id: 'u', membershipType: 'premium' as const, memberSince: '2024-01-15' }

describe('toPrefill', () => {
  it('splits the name on the first space', () => {
    expect(toPrefill({ ...base, name: 'Jane Doe', email: 'jane@example.com' })).toEqual({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    })
  })

  it('keeps everything after the first space as the last name', () => {
    expect(
      toPrefill({ ...base, name: 'Mary Jane van Dyke', email: 'm@example.com' }),
    ).toMatchObject({
      firstName: 'Mary',
      lastName: 'Jane van Dyke',
    })
  })

  it('handles a single name and extra spaces', () => {
    expect(toPrefill({ ...base, name: '  Cher  ', email: 'c@example.com' })).toMatchObject({
      firstName: 'Cher',
      lastName: '',
    })
  })
})
