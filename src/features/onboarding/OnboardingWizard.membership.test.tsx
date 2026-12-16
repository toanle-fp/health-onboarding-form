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

describe('OnboardingWizard membership step', () => {
  it('restores steps 3 and 4 after a refresh', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<OnboardingWizard />)
    await fillPersonalDetails(user)
    await clickNext(user)
    await fillEmergencyContact(user)
    await clickNext(user)
    await user.click(screen.getByRole('checkbox', { name: 'Asthma' }))
    await clickNext(user)
    await user.click(screen.getByRole('radio', { name: 'Premium Membership' }))
    unmount()

    render(<OnboardingWizard />)
    expect(stepHeading()).toHaveTextContent('Choose a membership')
    expect(screen.getByRole('radio', { name: 'Premium Membership' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Monthly' })).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('checkbox', { name: 'Asthma' })).toBeChecked()
  })
})
