import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderStep } from '../../../test/renderStep'
import { HealthStep } from './HealthStep'

const checkbox = (name: string) => screen.getByRole('checkbox', { name })
const CLEARANCE_NOTE =
  'Some of the conditions you selected need a medical clearance from your doctor before you start training.'
const ACK_LABEL = 'I will provide a medical clearance before my first session'
const NONE_SELECTED_ERROR = 'Select at least one option, or "None of the above"'

function renderHealthStep() {
  return renderStep(<HealthStep />, { step: 'health' })
}

describe('HealthStep', () => {
  it('groups the conditions under the main question', () => {
    renderHealthStep()
    expect(screen.getByRole('group', { name: 'Do any of these apply to you?' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Heart and circulation' })).toBeInTheDocument()
    expect(checkbox('Heart Disease')).toBeInTheDocument()
    expect(checkbox('None of the above')).toBeInTheDocument()
  })

  it('makes "None of the above" and the conditions mutually exclusive', async () => {
    const { user } = renderHealthStep()
    await user.click(checkbox('Asthma'))
    await user.click(checkbox('None of the above'))
    expect(checkbox('None of the above')).toBeChecked()
    expect(checkbox('Asthma')).not.toBeChecked()

    await user.click(checkbox('Arthritis'))
    expect(checkbox('Arthritis')).toBeChecked()
    expect(checkbox('None of the above')).not.toBeChecked()
  })

  it('shows the clearance note and checkbox only while a condition needs clearance', async () => {
    const { user } = renderHealthStep()
    await user.click(checkbox('Asthma'))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: ACK_LABEL })).not.toBeInTheDocument()

    await user.click(checkbox('Pregnancy'))
    expect(screen.getByRole('note')).toHaveTextContent(CLEARANCE_NOTE)
    expect(checkbox(ACK_LABEL)).not.toBeChecked()

    await user.click(checkbox('Pregnancy'))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('resets the acknowledgement when no selected condition needs clearance any more', async () => {
    const { user } = renderHealthStep()
    await user.click(checkbox('Pregnancy'))
    await user.click(checkbox(ACK_LABEL))
    await user.click(checkbox('Pregnancy'))
    await user.click(checkbox('Epilepsy'))
    expect(checkbox(ACK_LABEL)).not.toBeChecked()
  })

  it('asks for at least one option and focuses the first checkbox', async () => {
    const { user, onValid } = renderHealthStep()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(
      screen.getByText('Select at least one option, or "None of the above"'),
    ).toBeInTheDocument()
    expect(checkbox('Heart Disease')).toHaveFocus()
    expect(onValid).not.toHaveBeenCalled()
  })

  it('does not show the group error while a keyboard user tabs through the list', async () => {
    const { user } = renderHealthStep()
    checkbox('Heart Disease').focus()
    await user.tab()
    expect(checkbox('High Blood Pressure')).toHaveFocus()
    expect(screen.queryByText(NONE_SELECTED_ERROR)).not.toBeInTheDocument()
  })

  it('shows the group error once focus leaves the whole list', async () => {
    const { user } = renderHealthStep()
    checkbox('None of the above').focus()
    await user.tab()
    expect(screen.getByText(NONE_SELECTED_ERROR)).toBeInTheDocument()
  })

  it('puts the group error above the options and links it to the checkboxes', async () => {
    const { user } = renderHealthStep()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    const error = screen.getByText(NONE_SELECTED_ERROR)
    expect(
      error.compareDocumentPosition(checkbox('Heart Disease')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(checkbox('Heart Disease')).toHaveAccessibleDescription(NONE_SELECTED_ERROR)
    expect(checkbox('Heart Disease')).toBeInvalid()
    expect(checkbox('None of the above')).toHaveAccessibleDescription(NONE_SELECTED_ERROR)
  })

  it('requires the acknowledgement when a condition needs clearance', async () => {
    const { user, onValid } = renderHealthStep()
    await user.click(checkbox('Heart Disease'))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(
      screen.getByText('Please confirm you will provide a medical clearance'),
    ).toBeInTheDocument()
    expect(onValid).not.toHaveBeenCalled()

    await user.click(checkbox(ACK_LABEL))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(onValid).toHaveBeenCalledTimes(1)
  })

  it('counts the characters in the optional notes', async () => {
    const { user } = renderHealthStep()
    const notes = screen.getByLabelText('Anything else we should know? (optional)')
    expect(notes).toHaveAttribute('maxLength', '500')
    await user.type(notes, 'Hi')
    expect(screen.getByText('2 / 500')).toBeInTheDocument()
  })
})
