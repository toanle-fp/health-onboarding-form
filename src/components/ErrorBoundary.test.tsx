import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reportError } from '../lib/reportError'
import { ErrorBoundary } from './ErrorBoundary'

vi.mock('../lib/reportError', () => ({ reportError: vi.fn() }))

const BROKEN = 'broken-state'

/** Throws while the "broken" flag is in sessionStorage, like a draft that crashes the page. */
function Fragile() {
  if (sessionStorage.getItem(BROKEN)) throw new Error('Bad draft')
  return <p>Form is working</p>
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // React logs caught render errors; keep the test output readable.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(reportError).mockClear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders its children when nothing goes wrong', () => {
    render(
      <ErrorBoundary>
        <Fragile />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Form is working')).toBeInTheDocument()
  })

  it('shows a fallback and reports the error when a child throws', () => {
    sessionStorage.setItem(BROKEN, 'yes')
    render(
      <ErrorBoundary>
        <Fragile />
      </ErrorBoundary>,
    )
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong')
    expect(alert).toHaveTextContent('Sorry, something went wrong on our side. You can start again.')
    expect(reportError).toHaveBeenCalledTimes(1)
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Bad draft' }),
      expect.objectContaining({ componentStack: expect.any(String) }),
    )
  })

  it('runs onReset before rendering the children again', async () => {
    sessionStorage.setItem(BROKEN, 'yes')
    const onReset = vi.fn(() => sessionStorage.removeItem(BROKEN))
    render(
      <ErrorBoundary onReset={onReset}>
        <Fragile />
      </ErrorBoundary>,
    )
    await userEvent.setup().click(screen.getByRole('button', { name: 'Start over' }))
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Form is working')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
