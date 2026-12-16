import { describe, expect, it } from 'vitest'
import { isValidPersonName } from './name'

describe('isValidPersonName', () => {
  it.each([
    'Jane',
    "O'Brien",
    'O’Brien',
    'Mary-Jane',
    'Nguyễn Văn An',
    'José',
    'J. R.',
    '  Jane  ',
  ])('accepts %j', (name) => {
    expect(isValidPersonName(name)).toBe(true)
  })

  it('accepts accents typed as separate combining characters', () => {
    expect(isValidPersonName('Nguyễn'.normalize('NFD'))).toBe(true)
  })

  it.each(['', '   ', '123', '!!!', '---', "'Jane", 'Jane2', 'J@ne', 'Jane_Doe'])(
    'rejects %j',
    (name) => {
      expect(isValidPersonName(name)).toBe(false)
    },
  )
})
