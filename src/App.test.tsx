import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { DRAFT_KEY, saveDraft } from './features/onboarding/draftStorage'
import { STEPS } from './features/onboarding/steps'
import { validRegistration } from './test/fixtures'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('App', () => {
  it('renders the sign-up heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Join the gym' })).toBeInTheDocument()
  })

  it('recovers from a draft that crashes the wizard by starting a fresh form', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { termsAccepted: _terms, ...values } = validRegistration
    saveDraft(sessionStorage, { version: 1, stepIndex: 0, maxVisitedIndex: 0, values })

    // Simulate a bug that crashes the first step whenever a draft is loaded.
    const personal = STEPS[0]
    const Original = personal.Component
    vi.spyOn(personal, 'Component', 'get').mockImplementation(() =>
      sessionStorage.getItem(DRAFT_KEY) === null
        ? Original
        : () => {
            throw new Error('Wizard crashed')
          },
    )

    render(<App />)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Start over' }))
    expect(screen.getByLabelText('First name')).toHaveValue('')
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })
})
