import { describe, expect, it } from 'vitest'
import { isSamePhone, isValidAuPhone, normalizeAuPhone } from './phone'

describe('normalizeAuPhone', () => {
  it('turns +61 into a leading 0 and strips spaces', () => {
    expect(normalizeAuPhone('+61 412 345 678')).toBe('0412345678')
  })

  it('strips brackets and dashes', () => {
    expect(normalizeAuPhone('(02) 9876-5432')).toBe('0298765432')
  })
})

describe('isValidAuPhone', () => {
  it('accepts a spaced mobile number', () => {
    expect(isValidAuPhone('0412 345 678')).toBe(true)
  })

  it('accepts a landline in international format', () => {
    expect(isValidAuPhone('+61 2 9876 5432')).toBe(true)
  })

  it('rejects an invalid area code', () => {
    expect(isValidAuPhone('0112345678')).toBe(false)
  })

  it('rejects a number with 9 digits', () => {
    expect(isValidAuPhone('041234567')).toBe(false)
  })

  it('rejects letters', () => {
    expect(isValidAuPhone('04123abcde')).toBe(false)
  })
})

describe('isSamePhone', () => {
  it('treats +61 and 0 formats of the same number as equal', () => {
    expect(isSamePhone('0412 345 678', '+61412345678')).toBe(true)
  })

  it('treats different numbers as different', () => {
    expect(isSamePhone('0412345678', '0298765432')).toBe(false)
  })
})
