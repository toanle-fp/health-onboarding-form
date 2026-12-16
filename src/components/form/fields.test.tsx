import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RELATIONSHIPS } from '../../features/onboarding/schema'
import { renderStep } from '../../test/renderStep'
import { CheckboxField } from './CheckboxField'
import { SelectField } from './SelectField'
import { TextField } from './TextField'

describe('TextField', () => {
  it('is labelled', () => {
    renderStep(<TextField name="firstName" label="First name" />)
    expect(screen.getByLabelText('First name')).toBeInTheDocument()
  })

  it('links the error message to the input after a failed submit', async () => {
    const { user } = renderStep(<TextField name="firstName" label="First name" />)
    await user.click(screen.getByRole('button', { name: 'Next' }))

    const input = screen.getByLabelText('First name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.getAttribute('aria-describedby')).toContain('firstName-error')
    expect(document.getElementById('firstName-error')).toHaveTextContent('Enter your first name')
  })

  it('clears the error once a valid value is typed', async () => {
    const { user } = renderStep(<TextField name="firstName" label="First name" />)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(screen.getByLabelText('First name'), 'Jane')
    await user.tab()

    expect(screen.queryByText('Enter your first name')).not.toBeInTheDocument()
    expect(screen.getByLabelText('First name')).toHaveAttribute('aria-invalid', 'false')
  })

  it('shows the error only after the field has been left', async () => {
    const { user } = renderStep(<TextField name="email" label="Email" type="email" />)
    const input = screen.getByLabelText('Email')
    await user.type(input, 'jane@')
    expect(screen.queryByText('Enter a valid email address')).not.toBeInTheDocument()
    await user.tab()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
  })

  it('links a hint to the input', () => {
    renderStep(<TextField name="phone" label="Phone" type="tel" hint="e.g. 0412 345 678" />)
    const input = screen.getByLabelText('Phone')
    expect(input.getAttribute('aria-describedby')).toContain('phone-hint')
    expect(document.getElementById('phone-hint')).toHaveTextContent('e.g. 0412 345 678')
  })

  it('renders a textarea with a length limit', () => {
    renderStep(<TextField name="healthNotes" label="Notes" textarea maxLength={500} />, {
      step: 'health',
    })
    const textarea = screen.getByLabelText('Notes')
    expect(textarea.tagName).toBe('TEXTAREA')
    expect(textarea).toHaveAttribute('maxLength', '500')
  })
})

describe('SelectField', () => {
  it('shows the placeholder and each option, and reports a missing choice', async () => {
    const { user } = renderStep(
      <SelectField
        name="emergencyContact.relationship"
        label="Relationship"
        options={RELATIONSHIPS}
        placeholder="Choose…"
      />,
      { step: 'emergency' },
    )
    const select = screen.getByLabelText('Relationship')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Choose…',
      ...RELATIONSHIPS,
    ])

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById('emergencyContact.relationship-error')).toHaveTextContent(
      'Choose a relationship',
    )

    await user.selectOptions(select, 'Friend')
    expect(select).toHaveValue('Friend')
  })
})

describe('CheckboxField', () => {
  it('is labelled and reports an unticked required box', async () => {
    const { user } = renderStep(
      <CheckboxField name="termsAccepted" label="I agree to the membership terms and conditions" />,
      { step: 'review' },
    )
    const checkbox = screen.getByRole('checkbox', {
      name: 'I agree to the membership terms and conditions',
    })
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById('termsAccepted-error')).toHaveTextContent(
      'You must accept the terms to continue',
    )

    await user.click(checkbox)
    expect(checkbox).toBeChecked()
  })
})
