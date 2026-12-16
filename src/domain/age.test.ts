import { describe, expect, it } from 'vitest'
import { getAge, toIsoDate } from './age'

// Always build "today" with local-time constructors: new Date('YYYY-MM-DD') parses as UTC.
describe('getAge', () => {
  it('counts a birthday that falls today', () => {
    expect(getAge('2000-12-15', new Date(2026, 11, 15))).toBe(26)
  })

  it('does not count a birthday that is tomorrow', () => {
    expect(getAge('2000-12-16', new Date(2026, 11, 15))).toBe(25)
  })

  it('treats a 29 February birthday as reached on 1 March in non-leap years', () => {
    expect(getAge('2008-02-29', new Date(2026, 1, 28))).toBe(17)
    expect(getAge('2008-02-29', new Date(2026, 2, 1))).toBe(18)
  })

  it('returns null for dates that do not exist', () => {
    expect(getAge('2026-02-30', new Date(2026, 11, 15))).toBeNull()
    expect(getAge('2026-13-01', new Date(2026, 11, 15))).toBeNull()
  })

  it('returns null for empty or malformed input', () => {
    expect(getAge('', new Date())).toBeNull()
    expect(getAge('15/12/2000', new Date())).toBeNull()
  })

  it('returns a negative age for a future date', () => {
    expect(getAge('2027-01-01', new Date(2026, 11, 15))).toBeLessThan(0)
  })
})

describe('toIsoDate', () => {
  it('formats a local date as YYYY-MM-DD with zero padding', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toIsoDate(new Date(2026, 11, 15, 23, 59))).toBe('2026-12-15')
  })
})
