import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { validRegistration } from '../../../test/fixtures'
import { renderStep } from '../../../test/renderStep'
import { ReviewStep } from './ReviewStep'

function renderReview(overrides = {}) {
  const onEdit = vi.fn()
  const result = renderStep(<ReviewStep onEdit={onEdit} />, {
    step: 'review',
    defaultValues: { ...validRegistration, termsAccepted: false, ...overrides },
  })
  return { ...result, onEdit }
}

const section = (name: string) => screen.getByRole('region', { name })

describe('ReviewStep', () => {
  it('shows what the member entered on each earlier step', () => {
    renderReview()
    const about = section('About you')
    expect(within(about).getByText('Jane')).toBeInTheDocument()
    expect(within(about).getByText('jane@example.com')).toBeInTheDocument()
    expect(within(about).getByText('20 May 1996')).toBeInTheDocument()

    const emergency = section('Emergency contact')
    expect(within(emergency).getByText('Sam Doe')).toBeInTheDocument()
    expect(within(emergency).getByText('Partner')).toBeInTheDocument()

    expect(within(section('Your health')).getByText('Asthma')).toBeInTheDocument()

    const membership = section('Choose a membership')
    expect(within(membership).getByText('Premium Membership')).toBeInTheDocument()
    expect(within(membership).getByText('$49.99 / month')).toBeInTheDocument()
  })

  it('lists every selected condition and the notes', () => {
    renderReview({ healthConditionIds: ['asthma', 'arthritis'], healthNotes: 'Bad knee' })
    const health = section('Your health')
    expect(within(health).getByText('Asthma')).toBeInTheDocument()
    expect(within(health).getByText('Arthritis')).toBeInTheDocument()
    expect(within(health).getByText('Bad knee')).toBeInTheDocument()
  })

  it('says when the member gave no health notes', () => {
    renderReview()
    expect(within(section('Your health')).getByText('None')).toBeInTheDocument()
  })

  it('shows the medical clearance commitment when a condition needs it', () => {
    renderReview({ healthConditionIds: ['heart-disease'], medicalClearanceAcknowledged: true })
    expect(
      within(section('Your health')).getByText('Will provide before the first session'),
    ).toBeInTheDocument()
  })

  it('says "Not selected" for an empty choice instead of a blank row', () => {
    renderReview({
      healthConditionIds: [],
      membershipTierId: '',
      emergencyContact: { ...validRegistration.emergencyContact, relationship: '' },
    })
    expect(within(section('Emergency contact')).getByText('Not selected')).toBeInTheDocument()
    expect(within(section('Your health')).getByText('Not selected')).toBeInTheDocument()
    const membership = section('Choose a membership')
    expect(within(membership).getByText('Not selected')).toBeInTheDocument()
    expect(within(membership).getByText('—')).toBeInTheDocument()
  })

  it('opens the step to edit', async () => {
    const { user, onEdit } = renderReview()
    await user.click(screen.getByRole('button', { name: 'Edit Your health' }))
    expect(onEdit).toHaveBeenCalledWith('health')
  })

  it('requires the terms to be accepted', async () => {
    const { user, onValid } = renderReview()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('You must accept the terms to continue')).toBeInTheDocument()
    expect(onValid).not.toHaveBeenCalled()

    await user.click(
      screen.getByRole('checkbox', { name: 'I agree to the membership terms and conditions' }),
    )
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(onValid).toHaveBeenCalled()
  })
})
