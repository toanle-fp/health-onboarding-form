import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  clickNext,
  fillEmergencyContact,
  fillPersonalDetails,
  stepHeading,
} from '../../test/wizard'
import { OnboardingWizard } from './OnboardingWizard'

describe('OnboardingWizard health step', () => {
  it('keeps the selected conditions after Next and Back', async () => {
    const user = userEvent.setup()
    render(<OnboardingWizard />)
    await fillPersonalDetails(user)
    await clickNext(user)
    await fillEmergencyContact(user)
    await clickNext(user)
    expect(stepHeading()).toHaveTextContent('Your health')

    await user.click(screen.getByRole('checkbox', { name: 'Asthma' }))
    await clickNext(user)
    expect(stepHeading()).toHaveTextContent('Choose a membership')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('checkbox', { name: 'Asthma' })).toBeChecked()
  })
})
