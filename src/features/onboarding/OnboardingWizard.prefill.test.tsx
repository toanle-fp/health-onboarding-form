import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { validRegistration } from '../../test/fixtures'
import { saveDraft } from './draftStorage'
import { OnboardingWizard } from './OnboardingWizard'

const PREFILL = { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }

describe('OnboardingWizard prefill', () => {
  it('starts from the account details when there is no draft', () => {
    render(<OnboardingWizard prefill={PREFILL} />)
    expect(screen.getByLabelText('First name')).toHaveValue('Jane')
    expect(screen.getByLabelText('Email')).toHaveValue('jane@example.com')
    expect(screen.getByLabelText('Phone')).toHaveValue('')
  })

  it('keeps the draft rather than the account details after a refresh', () => {
    const { termsAccepted: _terms, ...values } = validRegistration
    saveDraft(sessionStorage, {
      version: 1,
      stepIndex: 0,
      maxVisitedIndex: 0,
      values: { ...values, firstName: 'Janet', email: 'janet@example.com' },
    })
    render(<OnboardingWizard prefill={PREFILL} />)
    expect(screen.getByLabelText('First name')).toHaveValue('Janet')
    expect(screen.getByLabelText('Email')).toHaveValue('janet@example.com')
  })

  it('does not save a draft for a form that only holds the account details', () => {
    const { unmount } = render(<OnboardingWizard prefill={PREFILL} />)
    unmount()
    expect(sessionStorage.length).toBe(0)
  })
})
