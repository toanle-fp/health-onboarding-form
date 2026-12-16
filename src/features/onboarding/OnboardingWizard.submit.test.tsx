import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RegistrationError, submitRegistration } from '../../api/registration'
import { validRegistration } from '../../test/fixtures'
import { stepHeading } from '../../test/wizard'
import { DRAFT_KEY, saveDraft } from './draftStorage'
import { OnboardingWizard } from './OnboardingWizard'

vi.mock('../../api/registration', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/registration')>()
  return { ...actual, submitRegistration: vi.fn() }
})

const submit = vi.mocked(submitRegistration)
const TERMS = 'I agree to the membership terms and conditions'
const FAILURE = "We couldn't complete your registration. Please try again."

/** Opens the wizard on Review with every earlier step filled in from validRegistration. */
function renderAtReview() {
  const { termsAccepted: _terms, ...values } = validRegistration
  saveDraft(sessionStorage, { version: 1, stepIndex: 4, maxVisitedIndex: 4, values })
  const user = userEvent.setup()
  return { user, ...render(<OnboardingWizard />) }
}

const submitButton = () => screen.getByRole('button', { name: /Submit registration|Submitting/ })

async function acceptTermsAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('checkbox', { name: TERMS }))
  await user.click(submitButton())
}

describe('OnboardingWizard submit', () => {
  beforeEach(() => {
    submit.mockReset()
  })

  it('labels the final button "Submit registration"', () => {
    renderAtReview()
    expect(stepHeading()).toHaveTextContent('Review and submit')
    expect(submitButton()).toHaveTextContent('Submit registration')
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('does not submit until the terms are accepted', async () => {
    const { user } = renderAtReview()
    await user.click(submitButton())
    expect(screen.getByText('You must accept the terms to continue')).toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })

  it('submits once however many times the member clicks or presses Enter', async () => {
    submit.mockReturnValue(new Promise(() => {}))
    const { user } = renderAtReview()
    await user.click(screen.getByRole('checkbox', { name: TERMS }))
    await user.dblClick(submitButton())
    await user.keyboard('{Enter}')
    expect(submit).toHaveBeenCalledTimes(1)
    expect(submitButton()).toBeDisabled()
    expect(submitButton()).toHaveTextContent('Submitting…')
  })

  it('calls the API once when two submits arrive in the same tick', async () => {
    submit.mockReturnValue(new Promise(() => {}))
    const { user } = renderAtReview()
    await user.click(screen.getByRole('checkbox', { name: TERMS }))
    const form = screen.getByRole('form')
    await act(async () => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('freezes every way to change or leave the form while submitting', async () => {
    submit.mockReturnValue(new Promise(() => {}))
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)
    expect(screen.getByRole('button', { name: 'Edit Your health' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Step 1: About you' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Start over' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: TERMS })).toBeDisabled()
  })

  it('sends the parsed data, with the phone numbers normalised', async () => {
    submit.mockReturnValue(new Promise(() => {}))
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'jane@example.com',
        phone: '0412345678',
        membershipTierId: 'premium',
        termsAccepted: true,
      }),
    )
  })

  it('keeps everything and lets the member retry when the registration fails', async () => {
    submit.mockRejectedValueOnce(new RegistrationError(FAILURE))
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(FAILURE)
    expect(screen.getByText('Premium Membership')).toBeInTheDocument()
    expect(sessionStorage.getItem(DRAFT_KEY)).not.toBeNull()

    submit.mockResolvedValueOnce({ referenceId: 'FP-ABCD1234', requiresMedicalClearance: false })
    await user.click(submitButton())
    expect(submit).toHaveBeenCalledTimes(2)
    expect(await screen.findByRole('heading', { name: 'Welcome, Jane!' })).toBeInTheDocument()
  })

  it('moves focus to the failure message so keyboard users are not left at the top', async () => {
    submit.mockRejectedValueOnce(new RegistrationError(FAILURE))
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)

    const alert = await screen.findByRole('alert')
    await waitFor(() => expect(alert).toHaveFocus())
  })

  it('moves focus to the failure message again when a retry fails the same way', async () => {
    submit.mockRejectedValue(new RegistrationError(FAILURE))
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)
    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus())

    await user.click(submitButton())
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus())
  })

  it('shows a generic failure message and reports an unexpected error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new TypeError('Failed to fetch')
    submit.mockRejectedValueOnce(failure)
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(FAILURE)
    expect(log).toHaveBeenCalledWith(failure, undefined)
    log.mockRestore()
  })

  it('welcomes the member with their reference number', async () => {
    submit.mockResolvedValue({ referenceId: 'FP-ABCD1234', requiresMedicalClearance: false })
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)

    const heading = await screen.findByRole('heading', { name: 'Welcome, Jane!' })
    expect(heading).toHaveFocus()
    expect(screen.getByText('FP-ABCD1234')).toBeInTheDocument()
    expect(screen.queryByText(/medical clearance/)).not.toBeInTheDocument()
  })

  it('reminds the member about the medical clearance when it is needed', async () => {
    submit.mockResolvedValue({ referenceId: 'FP-ABCD1234', requiresMedicalClearance: true })
    const { user } = renderAtReview()
    await acceptTermsAndSubmit(user)
    await screen.findByRole('heading', { name: 'Welcome, Jane!' })
    expect(screen.getByText(/bring your medical clearance/i)).toBeInTheDocument()
  })

  it('forgets the draft after a successful registration', async () => {
    submit.mockResolvedValue({ referenceId: 'FP-ABCD1234', requiresMedicalClearance: false })
    const { user, unmount } = renderAtReview()
    await acceptTermsAndSubmit(user)
    await screen.findByRole('heading', { name: 'Welcome, Jane!' })

    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })
    unmount()
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()

    render(<OnboardingWizard />)
    expect(stepHeading()).toHaveTextContent('About you')
    expect(screen.getByLabelText('First name')).toHaveValue('')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('opens the earlier step whose data became invalid, with the error showing', async () => {
    const { user } = renderAtReview()
    await user.click(screen.getByRole('button', { name: 'Edit About you' }))
    expect(stepHeading()).toHaveTextContent('About you')
    await user.clear(screen.getByLabelText('Phone'))
    await user.type(screen.getByLabelText('Phone'), '0298 765 432')
    await user.click(screen.getByRole('button', { name: 'Step 5: Review and submit' }))
    expect(stepHeading()).toHaveTextContent('Review and submit')

    await acceptTermsAndSubmit(user)
    expect(stepHeading()).toHaveTextContent('Emergency contact')
    expect(screen.getByText('Use a different number from your own')).toBeInTheDocument()
    // react-hook-form's setFocus focuses on the next tick.
    await waitFor(() => expect(screen.getByLabelText('Phone')).toHaveFocus())
    expect(submit).not.toHaveBeenCalled()
  })

  it('does not jump to Review past a step that is no longer valid', async () => {
    const { user } = renderAtReview()
    await user.click(screen.getByRole('button', { name: 'Edit Your health' }))
    await user.click(screen.getByRole('checkbox', { name: 'Heart Disease' }))
    await user.click(screen.getByRole('button', { name: 'Step 5: Review and submit' }))
    expect(stepHeading()).toHaveTextContent('Your health')
    expect(
      screen.getByText('Please confirm you will provide a medical clearance'),
    ).toBeInTheDocument()
  })
})
