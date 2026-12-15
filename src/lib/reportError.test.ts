import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportError } from './reportError'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('reportError', () => {
  it('logs the error with its context', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('boom')
    reportError(error, { componentStack: 'at Wizard' })
    expect(log).toHaveBeenCalledWith(error, { componentStack: 'at Wizard' })
  })
})
