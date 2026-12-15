import { act, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { fillPersonalDetails, stepHeading } from '../../test/wizard'
import { OnboardingWizard } from './OnboardingWizard'

function setup() {
  const user = userEvent.setup()
  render(<OnboardingWizard />)
  return user
}

describe('OnboardingWizard', () => {
  it('stays on step 1 and focuses the first invalid field', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(stepHeading()).toHaveTextContent('About you')
    expect(screen.getByText('Enter your first name')).toBeInTheDocument()
    expect(screen.getByLabelText('First name')).toHaveFocus()
  })

  it('clears an error while the user types a valid value, before leaving the field', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(screen.getByLabelText('First name'), 'Jane')

    expect(screen.getByLabelText('First name')).toHaveFocus()
    expect(screen.queryByText('Enter your first name')).not.toBeInTheDocument()
    expect(screen.getByLabelText('First name')).toHaveAttribute('aria-invalid', 'false')
  })

  it('does not move focus on first render, even in StrictMode', () => {
    render(
      <StrictMode>
        <OnboardingWizard />
      </StrictMode>,
    )
    expect(document.body).toHaveFocus()
  })

  it('announces the step position with the step heading', async () => {
    const user = setup()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Step 1 of 5: About you' }),
    ).toBeInTheDocument()
    await fillPersonalDetails(user)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(
      screen.getByRole('heading', { level: 2, name: 'Step 2 of 5: Emergency contact' }),
    ).toHaveFocus()
  })

  it('Enter in a field acts as Next', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.click(screen.getByLabelText('Email'))
    await user.keyboard('{Enter}')

    expect(stepHeading()).toHaveTextContent('Emergency contact')
    expect(stepHeading()).toHaveFocus()
  })

  it('does not show errors while typing on the next step', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(screen.getByLabelText('Phone'), '04')

    expect(screen.queryByText('Enter a valid Australian phone number')).not.toBeInTheDocument()
  })

  it('moves one step on a double-click of Next, with no errors on the new step', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.dblClick(screen.getByRole('button', { name: 'Next' }))

    expect(stepHeading()).toHaveTextContent('Emergency contact')
    expect(screen.queryByText("Enter your emergency contact's name")).not.toBeInTheDocument()
  })

  it('moves one step when two submits arrive before the first finishes', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    const form = screen.getByRole('form')
    await act(async () => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })

    expect(stepHeading()).toHaveTextContent('Emergency contact')
  })

  it('Back keeps values and does not validate', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(screen.getByLabelText('Name'), 'Sam')
    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(stepHeading()).toHaveTextContent('About you')
    expect(screen.getByLabelText('First name')).toHaveValue('Jane')
    expect(screen.getByLabelText('Date of birth')).toHaveValue('1996-05-20')
    expect(screen.queryByText(/^Enter /)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Sam')
  })

  it('stepper only allows visited steps', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.click(screen.getByRole('button', { name: 'Next' }))

    const progress = screen.getByRole('navigation', { name: 'Sign-up progress' })
    expect(progress.querySelector('[aria-current="step"]')).toHaveTextContent('Emergency contact')
    expect(screen.getByRole('button', { name: 'Step 1: About you' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Your health/ })).not.toBeInTheDocument()
  })

  it('jumping forward in the stepper validates the current step', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Step 1: About you' }))
    await user.clear(screen.getByLabelText('First name'))
    await user.click(screen.getByRole('button', { name: 'Step 2: Emergency contact' }))

    expect(stepHeading()).toHaveTextContent('About you')
    expect(screen.getByText('Enter your first name')).toBeInTheDocument()
  })

  it('shows the emergency contact errors, including the same-number rule', async () => {
    const user = setup()
    await fillPersonalDetails(user)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(screen.getByLabelText('Name'), 'Sam')
    await user.selectOptions(screen.getByLabelText('Relationship'), 'Friend')
    await user.type(screen.getByLabelText('Phone'), '+61 412 345 678')
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(stepHeading()).toHaveTextContent('Emergency contact')
    expect(screen.getByText('Use a different number from your own')).toBeInTheDocument()
  })
})
