import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { login } from '../assets/auth'
import { RegistrationError, submitRegistration } from './api/registration'
import App from './App'
import { DRAFT_KEY, saveDraft } from './features/onboarding/draftStorage'
import { STEPS } from './features/onboarding/steps'
import { makeToken, seedAuthToken, TEST_USER } from './test/auth'
import { validRegistration } from './test/fixtures'

vi.mock('../assets/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../assets/auth')>()
  return { ...actual, login: vi.fn() }
})

vi.mock('./api/registration', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api/registration')>()
  return { ...actual, submitRegistration: vi.fn() }
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('App', () => {
  it('disables Log out while the registration is being sent', async () => {
    vi.mocked(submitRegistration).mockReturnValue(new Promise(() => {}))
    seedAuthToken()
    const { termsAccepted: _terms, ...values } = validRegistration
    saveDraft(sessionStorage, { version: 1, stepIndex: 4, maxVisitedIndex: 4, values })
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()

    await user.click(
      screen.getByRole('checkbox', { name: 'I agree to the membership terms and conditions' }),
    )
    await user.click(screen.getByRole('button', { name: 'Submit registration' }))
    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
  })

  it('enables Log out again when the registration fails', async () => {
    vi.mocked(submitRegistration).mockRejectedValue(new RegistrationError('Try again later'))
    seedAuthToken()
    const { termsAccepted: _terms, ...values } = validRegistration
    saveDraft(sessionStorage, { version: 1, stepIndex: 4, maxVisitedIndex: 4, values })
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      screen.getByRole('checkbox', { name: 'I agree to the membership terms and conditions' }),
    )
    await user.click(screen.getByRole('button', { name: 'Submit registration' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again later')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
  })

  it('renders the sign-up heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Join the gym' })).toBeInTheDocument()
  })

  it('asks a signed-out visitor to sign in', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByLabelText('First name')).not.toBeInTheDocument()
  })

  it('pre-fills the form from the signed-in account', () => {
    seedAuthToken()
    render(<App />)
    expect(screen.getByLabelText('First name')).toHaveValue('Jane')
    expect(screen.getByLabelText('Last name')).toHaveValue('Doe')
    expect(screen.getByLabelText('Email')).toHaveValue('jane@example.com')
  })

  it('logs out, forgets the draft and returns to sign-in', async () => {
    seedAuthToken()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Phone'), '0412 345 678')
    await waitFor(() => expect(sessionStorage.getItem(DRAFT_KEY)).not.toBeNull())

    await user.click(screen.getByRole('button', { name: 'Log out' }))
    expect(confirm).toHaveBeenCalledWith('Log out? Your answers in this form will be cleared.')
    const heading = screen.getByRole('heading', { name: 'Sign in' })
    expect(heading).toHaveFocus()
    expect(localStorage.getItem('auth_token')).toBeNull()
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })

  it('keeps the member signed in when they cancel Log out', async () => {
    seedAuthToken()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Phone'), '0412 345 678')
    await waitFor(() => expect(sessionStorage.getItem(DRAFT_KEY)).not.toBeNull())

    await user.click(screen.getByRole('button', { name: 'Log out' }))
    expect(screen.getByLabelText('Phone')).toHaveValue('0412 345 678')
    expect(localStorage.getItem('auth_token')).not.toBeNull()
    expect(sessionStorage.getItem(DRAFT_KEY)).not.toBeNull()
  })

  it('logs out without asking when nothing has been entered', async () => {
    seedAuthToken()
    const confirm = vi.spyOn(window, 'confirm')
    render(<App />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }))
    expect(confirm).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('moves focus to the form after signing in', async () => {
    vi.mocked(login).mockResolvedValue({ token: makeToken(TEST_USER), user: TEST_USER })
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Email'), 'jane@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { level: 2, name: /About you/ })).toHaveFocus()
  })

  it('treats a malformed stored token as signed out', () => {
    localStorage.setItem('auth_token', `x.${btoa(JSON.stringify({ user: { id: 'x' } }))}.sig`)
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  it('recovers from a draft that crashes the wizard by starting a fresh form', async () => {
    seedAuthToken()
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
    // A fresh form: the draft's answers are gone, only the account details are filled in.
    expect(screen.getByLabelText('Phone')).toHaveValue('')
    expect(screen.getByLabelText('First name')).toHaveValue('Jane')
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })
})
